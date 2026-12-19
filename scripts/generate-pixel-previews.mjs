#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipeDir = path.join(repoRoot, 'public', 'data', 'recipes');
const mediaDir = path.join(repoRoot, 'public', 'media', 'recipes');
const defaultComfyUrl = process.env.COMFYUI_URL ?? 'http://127.0.0.1:8188';
const clientId = 'deepcuisine-pixel-previews';

const options = {
  comfyUrl: defaultComfyUrl,
  force: false,
  dryRun: false,
  updateJson: true,
  only: new Set(),
  filter: null,
  limit: null,
  seed: null,
  steps: 8,
  timeoutSeconds: 900,
  width: 1024,
  height: 768,
  pixelWidth: 256,
  pixelHeight: 192,
  colors: 28,
  dither: 'bayer-2',
};

function printHelp() {
  console.log(`Generate pixel-art preview images for all recipes via ComfyUI.

Usage: node scripts/generate-pixel-previews.mjs [options]

Options:
  --only <ids>        Comma-separated recipe ids to process
  --filter <text>     Only recipes whose id or title contains the text
  --limit <n>         Process at most n recipes
  --force             Regenerate images even when the PNG already exists
  --dry-run           Print prompts and targets without contacting ComfyUI
  --no-json           Do not update the recipe JSON image references
  --url <url>         ComfyUI base URL (default: $COMFYUI_URL or http://127.0.0.1:8188)
  --seed <n>          Override the deterministic per-recipe seed
  --steps <n>         Sampling steps (default: 8)
  --timeout <s>       Per-image timeout in seconds (default: 900)
  --help              Show this help

Requires ComfyUI with the Z-Image-Turbo int8 models:
  models/diffusion_models/z_image_turbo_int8_convrot.safetensors
  models/text_encoders/qwen_3_4b_fp8_mixed.safetensors
  models/vae/ae.safetensors`);
}

function parseArgs(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      i += 1;
      if (i >= argv.length) throw new Error(`Missing value for ${arg}`);
      return argv[i];
    };
    switch (arg) {
      case '--help':
      case '-h':
        printHelp();
        process.exit(0);
      case '--only':
        for (const id of next().split(',')) {
          if (id.trim()) options.only.add(id.trim());
        }
        break;
      case '--filter':
        options.filter = next().toLowerCase();
        break;
      case '--limit':
        options.limit = Number.parseInt(next(), 10);
        break;
      case '--force':
        options.force = true;
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--no-json':
        options.updateJson = false;
        break;
      case '--url':
        options.comfyUrl = next();
        break;
      case '--seed':
        options.seed = Number.parseInt(next(), 10);
        break;
      case '--steps':
        options.steps = Number.parseInt(next(), 10);
        break;
      case '--timeout':
        options.timeoutSeconds = Number.parseInt(next(), 10);
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }
  options.comfyUrl = options.comfyUrl.replace(/\/+$/, '');
}

function stableSeed(id) {
  const digest = createHash('sha256').update(id).digest();
  return digest.readUInt32BE(0) % 2147483647;
}

function buildPrompt(recipe) {
  const ingredients = (recipe.ingredients ?? [])
    .map((ingredient) => ingredient.name)
    .filter(Boolean)
    .slice(0, 10)
    .join(', ');
  const dish = [
    recipe.title,
    recipe.description,
    ingredients ? `Main ingredients: ${ingredients}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `16-bit pixel art food illustration of a close-up food photograph of a plated meal: ${dish} Served on a dark slate grey ceramic plate on a warm honey-brown wooden table, three-quarter top-down close-up view, food fills most of the frame, warm cozy home lighting, glossy appetizing highlights, rich saturated colors, crisp chunky square pixels, retro 16-bit video game art style, limited color palette with dithering, no text, no watermark, 4:3 landscape composition`;
}

function buildWorkflow(recipe) {
  const seed = options.seed ?? stableSeed(recipe.id);
  const prefix = `pixel_previews/${recipe.id}`;
  return {
    '28': {
      class_type: 'UNETLoader',
      _meta: { title: 'Load Z-Image-Turbo int8' },
      inputs: {
        unet_name: 'z_image_turbo_int8_convrot.safetensors',
        weight_dtype: 'default',
      },
    },
    '30': {
      class_type: 'CLIPLoader',
      _meta: { title: 'Load Qwen3 4B text encoder' },
      inputs: {
        clip_name: 'qwen_3_4b_fp8_mixed.safetensors',
        type: 'lumina2',
        device: 'default',
      },
    },
    '29': {
      class_type: 'VAELoader',
      _meta: { title: 'Load AE VAE' },
      inputs: { vae_name: 'ae.safetensors' },
    },
    '11': {
      class_type: 'ModelSamplingAuraFlow',
      _meta: { title: 'AuraFlow sampling shift 3' },
      inputs: { model: ['28', 0], shift: 3 },
    },
    '27': {
      class_type: 'CLIPTextEncode',
      _meta: { title: 'Positive prompt' },
      inputs: { text: buildPrompt(recipe), clip: ['30', 0] },
    },
    '33': {
      class_type: 'ConditioningZeroOut',
      _meta: { title: 'Zero negative conditioning' },
      inputs: { conditioning: ['27', 0] },
    },
    '13': {
      class_type: 'EmptySD3LatentImage',
      _meta: { title: `Empty ${options.width}x${options.height} latent` },
      inputs: { width: options.width, height: options.height, batch_size: 1 },
    },
    '3': {
      class_type: 'KSampler',
      _meta: { title: `Sample ${options.steps} steps` },
      inputs: {
        model: ['11', 0],
        positive: ['27', 0],
        negative: ['33', 0],
        latent_image: ['13', 0],
        seed,
        steps: options.steps,
        cfg: 1,
        sampler_name: 'res_multistep',
        scheduler: 'simple',
        denoise: 1,
      },
    },
    '8': {
      class_type: 'VAEDecode',
      _meta: { title: 'Decode image' },
      inputs: { samples: ['3', 0], vae: ['29', 0] },
    },
    '20': {
      class_type: 'ImageScale',
      _meta: { title: `Downscale to pixel grid ${options.pixelWidth}x${options.pixelHeight}` },
      inputs: {
        image: ['8', 0],
        upscale_method: 'area',
        width: options.pixelWidth,
        height: options.pixelHeight,
        crop: 'disabled',
      },
    },
    '21': {
      class_type: 'ImageQuantize',
      _meta: { title: `Quantize to ${options.colors} colors` },
      inputs: { image: ['20', 0], colors: options.colors, dither: options.dither },
    },
    '22': {
      class_type: 'ImageScale',
      _meta: { title: `Nearest-neighbor upscale to ${options.width}x${options.height}` },
      inputs: {
        image: ['21', 0],
        upscale_method: 'nearest-exact',
        width: options.width,
        height: options.height,
        crop: 'disabled',
      },
    },
    '9': {
      class_type: 'SaveImage',
      _meta: { title: 'Save pixel preview' },
      inputs: { images: ['22', 0], filename_prefix: prefix },
    },
  };
}

async function loadRecipes() {
  const entries = await readdir(recipeDir);
  const recipes = [];
  for (const entry of entries.sort()) {
    if (!entry.endsWith('.json') || entry === 'index.json') continue;
    const filePath = path.join(recipeDir, entry);
    const recipe = JSON.parse(await readFile(filePath, 'utf8'));
    if (!recipe.id) continue;
    recipes.push({ recipe, filePath });
  }
  return recipes;
}

function selectRecipes(recipes) {
  let selected = recipes;
  if (options.only.size > 0) {
    selected = selected.filter(({ recipe }) => options.only.has(recipe.id));
  }
  if (options.filter) {
    selected = selected.filter(({ recipe }) =>
      `${recipe.id} ${recipe.title}`.toLowerCase().includes(options.filter),
    );
  }
  if (options.limit !== null && Number.isFinite(options.limit)) {
    selected = selected.slice(0, options.limit);
  }
  return selected;
}

function pngReference(id) {
  return `media/recipes/${id}.png`;
}

function updateImageList(recipe) {
  const png = pngReference(recipe.id);
  const svg = `media/recipes/${recipe.id}.svg`;
  const images = Array.isArray(recipe.images) ? [...recipe.images] : [];
  if (images.includes(png)) return images;
  const svgIndex = images.indexOf(svg);
  if (svgIndex >= 0) {
    images[svgIndex] = png;
  } else {
    images.unshift(png);
  }
  return images;
}

async function writeRecipeJson({ recipe, filePath }) {
  const nextImages = updateImageList(recipe);
  const currentImages = Array.isArray(recipe.images) ? recipe.images : [];
  if (JSON.stringify(nextImages) === JSON.stringify(currentImages)) return false;
  const raw = await readFile(filePath, 'utf8');
  const pattern = /  "images": \[[\s\S]*?\]/;
  if (!pattern.test(raw)) {
    throw new Error(`Could not locate images block in ${filePath}`);
  }
  const block = `  "images": [\n${nextImages
    .map((image) => `    ${JSON.stringify(image)}`)
    .join(',\n')}\n  ]`;
  await writeFile(filePath, raw.replace(pattern, block), 'utf8');
  recipe.images = nextImages;
  return true;
}

async function comfyFetch(pathname, init) {
  const response = await fetch(`${options.comfyUrl}${pathname}`, init);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ComfyUI ${pathname} failed with ${response.status}: ${body.slice(0, 500)}`);
  }
  return response;
}

async function submitWorkflow(workflow) {
  const response = await comfyFetch('/prompt', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: workflow, client_id: clientId }),
  });
  const body = await response.json();
  if (body.error) {
    throw new Error(`ComfyUI rejected workflow: ${JSON.stringify(body.error)}`);
  }
  if (body.node_errors && Object.keys(body.node_errors).length > 0) {
    throw new Error(`ComfyUI node errors: ${JSON.stringify(body.node_errors)}`);
  }
  if (!body.prompt_id) throw new Error('ComfyUI did not return a prompt_id');
  return body.prompt_id;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForOutput(promptId) {
  const deadline = Date.now() + options.timeoutSeconds * 1000;
  for (;;) {
    const response = await comfyFetch(`/history/${promptId}`);
    const history = await response.json();
    const entry = history[promptId];
    if (entry) {
      const status = entry.status ?? {};
      if (status.status_str === 'error') {
        const messages = (status.messages ?? [])
          .filter(([, payload]) => payload?.exception_message)
          .map(([, payload]) => payload.exception_message)
          .join('; ');
        throw new Error(`ComfyUI execution failed: ${messages || 'unknown error'}`);
      }
      if (status.completed || status.status_str === 'success') {
        const outputs = entry.outputs ?? {};
        for (const nodeOutput of Object.values(outputs)) {
          const image = nodeOutput?.images?.[0];
          if (image) return image;
        }
        throw new Error('ComfyUI finished without image output');
      }
    }
    if (Date.now() > deadline) {
      throw new Error(`Timed out after ${options.timeoutSeconds}s waiting for prompt ${promptId}`);
    }
    await sleep(1000);
  }
}

async function downloadImage(image, destination) {
  const params = new URLSearchParams({
    filename: image.filename,
    subfolder: image.subfolder ?? '',
    type: image.type ?? 'output',
  });
  const response = await comfyFetch(`/view?${params.toString()}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const tmpPath = `${destination}.tmp`;
  await writeFile(tmpPath, buffer);
  await rename(tmpPath, destination);
}

async function verifyServer() {
  try {
    await comfyFetch('/system_stats');
  } catch (error) {
    throw new Error(
      `Cannot reach ComfyUI at ${options.comfyUrl}. Start ComfyUI or pass --url. (${error.message})`,
    );
  }
}

function formatDuration(seconds) {
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  return `${Math.floor(rounded / 60)}m ${rounded % 60}s`;
}

async function main() {
  parseArgs(process.argv.slice(2));
  if (!Number.isFinite(options.steps) || options.steps < 1) throw new Error('Invalid --steps');
  await mkdir(mediaDir, { recursive: true });

  const allRecipes = await loadRecipes();
  const targets = selectRecipes(allRecipes);
  if (targets.length === 0) {
    console.log('No recipes matched.');
    process.exit(1);
  }

  const stats = { generated: 0, skipped: 0, jsonUpdated: 0, failed: 0 };
  const startedAt = Date.now();

  if (options.dryRun) {
    for (const { recipe } of targets) {
      const pngPath = path.join(mediaDir, `${recipe.id}.png`);
      const exists = await readFile(pngPath).then(
        () => true,
        () => false,
      );
      console.log(`\n[${recipe.id}] ${recipe.title}${exists ? ' (png exists)' : ''}`);
      console.log(buildPrompt(recipe));
    }
    console.log(`\nDry run: ${targets.length} recipe(s).`);
    return;
  }

  await verifyServer();
  console.log(`ComfyUI: ${options.comfyUrl}`);
  console.log(`Processing ${targets.length} of ${allRecipes.length} recipe(s).`);

  for (let index = 0; index < targets.length; index += 1) {
    const { recipe, filePath } = targets[index];
    const label = `[${index + 1}/${targets.length}] ${recipe.id}`;
    const pngPath = path.join(mediaDir, `${recipe.id}.png`);
    const pngExists = await readFile(pngPath).then(
      () => true,
      () => false,
    );

    if (pngExists && !options.force) {
      let jsonChanged = false;
      if (options.updateJson) jsonChanged = await writeRecipeJson({ recipe, filePath });
      if (jsonChanged) stats.jsonUpdated += 1;
      stats.skipped += 1;
      console.log(`${label} skipped (png exists)`);
      continue;
    }

    const workflow = buildWorkflow(recipe);
    const itemStarted = Date.now();
    process.stdout.write(`${label} generating... `);
    try {
      const promptId = await submitWorkflow(workflow);
      const image = await waitForOutput(promptId);
      await downloadImage(image, pngPath);
      let jsonChanged = false;
      if (options.updateJson) jsonChanged = await writeRecipeJson({ recipe, filePath });
      if (jsonChanged) stats.jsonUpdated += 1;
      stats.generated += 1;
      const elapsed = (Date.now() - itemStarted) / 1000;
      console.log(`done in ${formatDuration(elapsed)}`);
    } catch (error) {
      stats.failed += 1;
      console.log(`FAILED: ${error.message}`);
    }
  }

  const totalElapsed = formatDuration((Date.now() - startedAt) / 1000);
  console.log(
    `\nSummary: ${stats.generated} generated, ${stats.skipped} skipped, ${stats.failed} failed, ${stats.jsonUpdated} JSON updated (${totalElapsed}).`,
  );
  if (stats.failed > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
