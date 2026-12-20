#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ingredientsPath = path.join(repoRoot, 'public', 'data', 'editor', 'ingredients.json');
const equipmentPath = path.join(repoRoot, 'public', 'data', 'equipment.json');
const mediaRoot = path.join(repoRoot, 'public', 'media');
const defaultComfyUrl = process.env.COMFYUI_URL ?? 'http://127.0.0.1:8188';
const clientId = 'kochcraft-catalog-images';

const kinds = {
  ingredient: {
    seedPath: ingredientsPath,
    collectionKey: null,
    mediaDir: 'ingredients',
    label: 'ingredient',
  },
  equipment: {
    seedPath: equipmentPath,
    collectionKey: 'equipment',
    mediaDir: 'equipment',
    label: 'equipment',
  },
};

const options = {
  comfyUrl: defaultComfyUrl,
  kind: 'all',
  force: false,
  dryRun: false,
  updateJson: true,
  only: new Set(),
  filter: null,
  limit: null,
  seed: null,
  steps: 8,
  timeoutSeconds: 900,
  width: 768,
  height: 576,
  outputWidth: 768,
  outputHeight: 576,
  quality: 80,
};

function printHelp() {
  console.log(`Generate cookbook-style images for all ingredient and equipment catalog entries via ComfyUI.

Usage: node scripts/generate-catalog-images.mjs [options]

Options:
  --kind <kind>       ingredient, equipment or all (default: all)
  --only <ids>        Comma-separated entry ids to process
  --filter <text>     Only entries whose id or name contains the text
  --limit <n>         Process at most n entries
  --force             Regenerate images even when the WebP already exists
  --dry-run           Print prompts and targets without contacting ComfyUI
  --no-json           Do not update the seed JSON image references
  --url <url>         ComfyUI base URL (default: $COMFYUI_URL or http://127.0.0.1:8188)
  --seed <n>          Override the deterministic per-entry seed
  --steps <n>         Sampling steps (default: 8)
  --quality <n>       WebP quality 1-100 (default: 80)
  --timeout <s>       Per-image timeout in seconds (default: 900)
  --help              Show this help

Prompts are read from the imagePrompt field of every entry in:
  public/data/editor/ingredients.json
  public/data/equipment.json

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
      case '--kind': {
        const value = next();
        if (!['ingredient', 'equipment', 'all'].includes(value)) {
          throw new Error(`Invalid --kind: ${value}`);
        }
        options.kind = value;
        break;
      }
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

function stableSeed(kind, id) {
  const digest = createHash('sha256').update(`${kind}:${id}`).digest();
  return digest.readUInt32BE(0) % 2147483647;
}

function imageReference(kind, id) {
  return `media/${kinds[kind].mediaDir}/${id}.webp`;
}

async function loadKind(kind) {
  const config = kinds[kind];
  const raw = await readFile(config.seedPath, 'utf8');
  const doc = JSON.parse(raw);
  const items = config.collectionKey ? doc[config.collectionKey] : doc;
  if (!Array.isArray(items)) {
    throw new Error(`Could not find ${kind} entries in ${config.seedPath}`);
  }
  return {
    kind,
    config,
    doc,
    raw,
    items: items.map((entry) => ({
      kind,
      entry,
      filePath: config.seedPath,
    })),
  };
}

async function loadAll() {
  const selectedKinds = options.kind === 'all' ? ['ingredient', 'equipment'] : [options.kind];
  const groups = [];
  for (const kind of selectedKinds) {
    groups.push(await loadKind(kind));
  }
  return groups;
}

function selectEntries(groups) {
  const selected = [];
  for (const group of groups) {
    for (const item of group.items) {
      const { id, name } = item.entry;
      if (!item.entry.imagePrompt || !item.entry.imagePrompt.trim()) {
        throw new Error(`Missing imagePrompt for ${item.kind} ${id}`);
      }
      if (options.only.size > 0 && !options.only.has(id)) continue;
      if (options.filter && !`${id} ${name ?? ''}`.toLowerCase().includes(options.filter)) continue;
      selected.push({ ...item, group });
    }
  }
  if (options.limit !== null && Number.isFinite(options.limit)) {
    return selected.slice(0, options.limit);
  }
  return selected;
}

function buildWorkflow(target) {
  const { entry, kind } = target;
  const seed = options.seed ?? stableSeed(kind, entry.id);
  const prefix = `catalog_images/${kind === 'ingredient' ? 'ingredients' : 'equipment'}/${entry.id}`;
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
      inputs: { text: entry.imagePrompt, clip: ['30', 0] },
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
    '9': {
      class_type: 'SaveImage',
      _meta: { title: 'Save catalog image' },
      inputs: { images: ['8', 0], filename_prefix: prefix },
    },
  };
}

async function writeEntryJson(target) {
  const { entry, kind, group } = target;
  const reference = imageReference(kind, entry.id);
  if (entry.image === reference) return false;
  entry.image = reference;
  await writeFile(group.filePath, JSON.stringify(group.doc, null, 2) + '\n', 'utf8');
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
  const tempPng = path.join(os.tmpdir(), `kochcraft-catalog-${process.pid}-${Date.now()}.png`);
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
  for (const config of Object.values(kinds)) {
    await mkdir(path.join(mediaRoot, config.mediaDir), { recursive: true });
  }

  const groups = await loadAll();
  const totalEntries = groups.reduce((sum, group) => sum + group.items.length, 0);
  const targets = selectEntries(groups);
  if (targets.length === 0) {
    console.log('No catalog entries matched.');
    process.exit(1);
  }

  const stats = { generated: 0, skipped: 0, jsonUpdated: 0, failed: 0 };
  const startedAt = Date.now();

  if (options.dryRun) {
    for (const target of targets) {
      const destination = path.join(mediaRoot, kinds[target.kind].mediaDir, `${target.entry.id}.webp`);
      const exists = await readFile(destination).then(
        () => true,
        () => false,
      );
      console.log(`\n[${target.kind}:${target.entry.id}] ${target.entry.name}${exists ? ' (webp exists)' : ''}`);
      console.log(target.entry.imagePrompt);
    }
    console.log(`\nDry run: ${targets.length} entry(s).`);
    return;
  }

  await verifyServer();
  console.log(`ComfyUI: ${options.comfyUrl}`);
  console.log(`Processing ${targets.length} of ${totalEntries} catalog entr${totalEntries === 1 ? 'y' : 'ies'}.`);

  for (let index = 0; index < targets.length; index += 1) {
    const target = targets[index];
    const { entry, kind } = target;
    const label = `[${index + 1}/${targets.length}] ${kind}:${entry.id}`;
    const destination = path.join(mediaRoot, kinds[kind].mediaDir, `${entry.id}.webp`);
    const webpExists = await readFile(destination).then(
      () => true,
      () => false,
    );

    if (webpExists && !options.force) {
      let jsonChanged = false;
      if (options.updateJson) jsonChanged = await writeEntryJson(target);
      if (jsonChanged) stats.jsonUpdated += 1;
      stats.skipped += 1;
      console.log(`${label} skipped (webp exists)`);
      continue;
    }

    const workflow = buildWorkflow(target);
    const itemStarted = Date.now();
    process.stdout.write(`${label} generating... `);
    try {
      const promptId = await submitWorkflow(workflow);
      const image = await waitForOutput(promptId);
      await savePreview(image, destination);
      let jsonChanged = false;
      if (options.updateJson) jsonChanged = await writeEntryJson(target);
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
