#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const recipeDir = path.join(repoRoot, 'public', 'data', 'recipes');
const mediaDir = path.join(repoRoot, 'public', 'media', 'recipes');
const overridesPath = path.join(repoRoot, 'scripts', 'recipe-preview-overrides.json');
const defaultComfyUrl = process.env.COMFYUI_URL ?? 'http://127.0.0.1:8188';
const clientId = 'kochcraft-recipe-previews';

const options = {
  comfyUrl: defaultComfyUrl,
  force: false,
  dryRun: false,
  updateJson: true,
  only: new Set(),
  filter: null,
  limit: null,
  seed: null,
  steps: 20,
  timeoutSeconds: 900,
  width: 1024,
  height: 768,
  outputWidth: 768,
  outputHeight: 576,
  quality: 80,
};

let promptOverrides = {};

async function loadPromptOverrides() {
  try {
    promptOverrides = JSON.parse(await readFile(overridesPath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw new Error(`Could not read ${overridesPath}: ${error.message}`);
  }
}

function printHelp() {
  console.log(`Generate realistic editorial preview images for all recipes via ComfyUI.

Usage: node scripts/generate-recipe-previews.mjs [options]

Options:
  --only <ids>        Comma-separated recipe ids to process
  --filter <text>     Only recipes whose id or title contains the text
  --limit <n>         Process at most n recipes
  --force             Regenerate images even when the WebP already exists
  --dry-run           Print prompts and targets without contacting ComfyUI
  --no-json           Do not update the recipe JSON image references
  --url <url>         ComfyUI base URL (default: $COMFYUI_URL or http://127.0.0.1:8188)
  --seed <n>          Override the deterministic per-recipe seed
  --steps <n>         Sampling steps (default: 20)
  --quality <n>       WebP quality 1-100 (default: 80)
  --timeout <s>       Per-image timeout in seconds (default: 900)
  --help              Show this help

Requires ComfyUI with the FLUX.1 Krea Dev fp8 models:
  models/diffusion_models/flux1-krea-dev_fp8_scaled.safetensors
  models/text_encoders/clip_l.safetensors
  models/text_encoders/t5xxl_fp16.safetensors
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
      case '--quality':
        options.quality = Number.parseInt(next(), 10);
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

function cleanDescription(recipe) {
  const description = (recipe.description ?? '').trim();
  return description && !/[.!?]$/.test(description) ? `${description}.` : description;
}

function isDoughRecipe(recipe) {
  return (
    recipe.id.startsWith('basis-teig-') ||
    recipe.id === 'pizzateig' ||
    recipe.id === 'basis-muerbeteig'
  );
}

function vesselFor(recipe) {
  const text = `${recipe.title} ${recipe.description ?? ''}`.toLowerCase();
  if (
    /suppe|eintopf|brühe|bruehe|ramen|pho\b|laksa|minestrone|chowder|borscht|borschtsch|tom yum|tom kha|harira|gazpacho|soup/.test(
      text,
    )
  ) {
    return 'in a ceramic bowl';
  }
  if (/\bsalat\b|\bsalad\b|\bbowl\b/.test(text)) return 'in a ceramic bowl';
  if (
    recipe.id.startsWith('brot-') ||
    /stollen|pumpernickel/.test(recipe.title.toLowerCase())
  ) {
    return 'on a wooden cutting board';
  }
  return 'on a ceramic plate';
}

function buildPrompt(recipe) {
  const override = promptOverrides[recipe.id];
  if (override) {
    return typeof override === 'string' ? override : override.prompt;
  }

  const title = (recipe.title ?? recipe.id).trim();
  const description = cleanDescription(recipe);

  if (isDoughRecipe(recipe)) {
    return `Close-up food photograph of freshly made raw dough for ${title}: a round ball of dough with a soft flour-dusted surface resting in a light ceramic bowl on a wooden kitchen counter, natural window light, realistic texture, shallow depth of field. No text, no labels, no watermark, no hands, no extra ingredients.`;
  }

  if (recipe.id.startsWith('basis-')) {
    return `Close-up food photograph of ${title}: ${description} The ${title} is served in a small plain ceramic bowl on a wooden table, shown up close and filling the frame, freshly prepared, natural daylight, realistic texture and color, shallow depth of field. No text, no labels, no watermark, no packaging, no extra props.`;
  }

  const subject = description ? `${title}: ${description}` : `${title}.`;
  return `Food photograph of ${subject} Served ${vesselFor(recipe)}; close-up editorial food photography, the finished dish is the main subject and fills most of the frame. Natural soft daylight, realistic colors and texture, shallow depth of field, clean simple background. No text, no labels, no watermark, no extra garnishes or props.`;
}

function buildWorkflow(recipe) {
  const override = promptOverrides[recipe.id];
  const overrideSeed =
    override && typeof override === 'object' && Number.isFinite(override.seed) ? override.seed : null;
  const seed = options.seed ?? overrideSeed ?? stableSeed(recipe.id);
  const prefix = `recipe_previews/${recipe.id}`;
  return {
    '28': {
      class_type: 'UNETLoader',
      _meta: { title: 'Load FLUX.1 Krea Dev fp8' },
      inputs: {
        unet_name: 'flux1-krea-dev_fp8_scaled.safetensors',
        weight_dtype: 'default',
      },
    },
    '30': {
      class_type: 'DualCLIPLoader',
      _meta: { title: 'Load CLIP-L and T5-XXL text encoders' },
      inputs: {
        clip_name1: 'clip_l.safetensors',
        clip_name2: 't5xxl_fp16.safetensors',
        type: 'flux',
        device: 'default',
      },
    },
    '29': {
      class_type: 'VAELoader',
      _meta: { title: 'Load AE VAE' },
      inputs: { vae_name: 'ae.safetensors' },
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
        model: ['28', 0],
        positive: ['27', 0],
        negative: ['33', 0],
        latent_image: ['13', 0],
        seed,
        steps: options.steps,
        cfg: 1,
        sampler_name: 'euler',
        scheduler: 'simple',
        denoise: 1,
      },
    },
    '8': {
      class_type: 'VAEDecode',
      _meta: { title: 'Decode image' },
      inputs: { samples: ['3', 0], vae: ['29', 0] },
    },
    '9': {
      class_type: 'SaveImage',
      _meta: { title: 'Save recipe preview' },
      inputs: { images: ['8', 0], filename_prefix: prefix },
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

function webpReference(id) {
  return `media/recipes/${id}.webp`;
}

function updateImageList(recipe) {
  const webp = webpReference(recipe.id);
  const legacy = [`media/recipes/${recipe.id}.png`, `media/recipes/${recipe.id}.svg`];
  const images = Array.isArray(recipe.images) ? [...recipe.images] : [];
  if (images.includes(webp)) return images;
  const legacyIndex = images.findIndex((image) => legacy.includes(image));
  if (legacyIndex >= 0) {
    images[legacyIndex] = webp;
  } else {
    images.unshift(webp);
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

async function savePreview(image, destination) {
  const params = new URLSearchParams({
    filename: image.filename,
    subfolder: image.subfolder ?? '',
    type: image.type ?? 'output',
  });
  const response = await comfyFetch(`/view?${params.toString()}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const tempPng = path.join(
    os.tmpdir(),
    `kochcraft-preview-${process.pid}-${Date.now()}.png`,
  );
  const tempWebp = `${destination}.tmp`;
  try {
    await writeFile(tempPng, buffer);
    await sharp(tempPng)
      .resize(options.outputWidth, options.outputHeight, { fit: 'cover' })
      .webp({ quality: options.quality })
      .toFile(tempWebp);
    await rename(tempWebp, destination);
  } finally {
    await unlink(tempPng).catch(() => {});
    await unlink(tempWebp).catch(() => {});
  }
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
  if (!Number.isFinite(options.quality) || options.quality < 1 || options.quality > 100) {
    throw new Error('Invalid --quality');
  }
  await mkdir(mediaDir, { recursive: true });
  await loadPromptOverrides();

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
      const webpPath = path.join(mediaDir, `${recipe.id}.webp`);
      const exists = await readFile(webpPath).then(
        () => true,
        () => false,
      );
      console.log(`\n[${recipe.id}] ${recipe.title}${exists ? ' (webp exists)' : ''}`);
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
    const webpPath = path.join(mediaDir, `${recipe.id}.webp`);
    const webpExists = await readFile(webpPath).then(
      () => true,
      () => false,
    );

    if (webpExists && !options.force) {
      let jsonChanged = false;
      if (options.updateJson) jsonChanged = await writeRecipeJson({ recipe, filePath });
      if (jsonChanged) stats.jsonUpdated += 1;
      stats.skipped += 1;
      console.log(`${label} skipped (webp exists)`);
      continue;
    }

    const workflow = buildWorkflow(recipe);
    const itemStarted = Date.now();
    process.stdout.write(`${label} generating... `);
    try {
      const promptId = await submitWorkflow(workflow);
      const image = await waitForOutput(promptId);
      await savePreview(image, webpPath);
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
