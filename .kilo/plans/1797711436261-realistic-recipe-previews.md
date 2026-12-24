# Realistic Recipe Previews (Editorial Food Photography)

## Context

- `scripts/generate-pixel-previews.mjs` generates the recipe previews with ComfyUI (Z-Image-Turbo int8, Qwen3 4B encoder, AE VAE, 8 steps).
- The pixel/retro look is produced by the script itself, not by the model:
  - `buildPrompt()` explicitly asks for `16-bit pixel art`, `retro 16-bit video game art style`, `limited color palette with dithering`, `crisp chunky square pixels`.
  - Workflow nodes `20`/`21`/`22` downscale to 256x192, quantize to 28 colors with Bayer dithering, and nearest-neighbor upscale back to 1024x768.
- The underlying Z-Image-Turbo model is general-purpose and can produce realistic food photography once the prompt and post-process are changed.
- 469 recipe JSON files reference `media/recipes/<id>.png`. The app displays `recipe.images[0]`; nothing in the app or tests depends on the `.png` extension (`tests/recipeContent.test.ts` only checks that files exist in `public/media/recipes`).
- No LoRAs are installed; the RTX 3060 (12 GB) is used only for inference. A style LoRA is not needed for basic realism and is out of scope for this plan (see Deferred).

## Decisions

- Style: warm editorial restaurant food photography (soft studio light, styled plating and props, three-quarter top-down close-up, 4:3).
- Output: WebP, 768x576, quality ~80, replacing the old PNG previews for all recipes.
- Render at 1024x768 with the existing model/sampler, then convert/resize with `sharp` (new devDependency, no new runtime dependency).
- Prompt and workflow changes are applied per recipe incrementally; recipe JSON `images` entries are updated from `.png`/`.svg` to `.webp`.
- Test batch + user glance before the multi-hour bulk run.

## Tasks

1. **Prepare spec documentation**
   - Load the `spec-driven-development` skill.
   - Update `specs/recipe-content/{state,techdesign,tasks}.md` to describe realistic editorial WebP previews instead of pixel-art previews and to name the new script; keep all other feature state untouched.
   - Update the outdated open point in `HANDOVER.md` about generated illustrations if it conflicts with the new state.

2. **Rewrite the preview generator**
   - `git mv scripts/generate-pixel-previews.mjs scripts/generate-recipe-previews.mjs`.
   - In `package.json`, replace the `pixel-previews` script with `recipe-previews` running the new file; add `sharp` to `devDependencies` (`npm install -D sharp`).
   - Options: keep `--only`, `--filter`, `--limit`, `--force`, `--dry-run`, `--no-json`, `--url`, `--seed`, `--steps`, `--timeout`; remove pixel options (`pixelWidth`, `pixelHeight`, `colors`, `dither`); add `--quality` (default 80).
   - Prompt in `buildPrompt(recipe)`: replace the pixel-art instruction with an editorial photograph instruction, for example:
     `Professional editorial food photograph of {title}: {description}. Main ingredients: {ingredients}. Plated on a dark ceramic plate, elegant restaurant plating, three-quarter top-down close-up view, food fills most of the frame, soft studio lighting, shallow depth of field, realistic textures, rich natural colors, photorealistic, no text, no watermark, 4:3 landscape composition`
     Keep the deterministic per-recipe seed (`stableSeed(id)`).
   - Workflow: keep the Z-Image loaders, `ModelSamplingAuraFlow`, `CLIPTextEncode`, `ConditioningZeroOut`, `EmptySD3LatentImage` (1024x768), `KSampler` (8 steps, cfg 1, `res_multistep`/`simple`), `VAEDecode` and `SaveImage` (prefix `recipe_previews/<id>`). Remove nodes `20`, `21`, `22`.
   - Save pipeline: download the PNG into a temp file under `os.tmpdir()`, convert with `sharp` to 768x576 WebP (`fit: 'cover'`, `quality`), write atomically (`.tmp` + rename) to `public/media/recipes/<id>.webp`, then delete the temp PNG.
   - `updateImageList(recipe)`: replace an existing `media/recipes/<id>.png` or `.svg` entry with `media/recipes/<id>.webp`, otherwise prepend it while preserving other entries; keep the existing skip-if-webp-exists logic so the run is resumable.
   - `writeRecipeJson` only rewrites the `images` block when it changed.
   - Update `printHelp()` and header comments/names from pixel wording to realistic previews.

3. **Test batch**
   - Check `system_stats` VRAM before generating; free memory if low.
   - Generate 4-6 varied recipes with `--force --only` (e.g. `de-wiener-schnitzel`, `it-lasagna-bolognese`, `as-gemuese-ramen`, `de-kaiserschmarrn`, `kichererbsen-curry`, `af-marokko-tajine-haehnchen`).
   - Inspect the WebP files: realism, no text/watermarks, consistent editorial style, food matches title/ingredients. Tune prompt wording, steps or quality if needed.
   - Show the samples to the user before the bulk run.

4. **Bulk regeneration**
   - Run `npm run recipe-previews -- --force` for all recipes (resumable: existing WebP files are skipped, so re-running after interruptions only fills gaps). On the RTX 3060 expect roughly 20-60 s per image, i.e. several hours total; use a background/no-hup run and check output logs/summary for failed ids.
   - Re-run failed ids with `--only` until the summary reports 0 failed.
   - Verify every recipe JSON references `media/recipes/<id>.webp` and the file exists.

5. **Remove superseded previews and fix PWA precaching**
   - Delete old `public/media/recipes/<id>.png` and `.svg` files that are no longer referenced by any recipe JSON (keep any file that is still referenced, e.g. extra images).
   - In `vite.config.ts`, add `webp` to `workbox.globPatterns` so previews are precached for offline use (mind total precache size; if it is too large, exclude `media/recipes/**` from precache and rely on runtime caching instead).

6. **Validate**
   - `npm run typecheck`
   - `npm test` (including `tests/recipeContent.test.ts` image existence check)
   - `npm run build`
   - Spot-check the built PWA (`npm run preview`) for recipe cards and recipe detail images.
   - Confirm total size of `public/media/recipes` is reasonable (target well below the old 26 MB; WebP 768x576 q80 should be roughly 40-100 KB each).

7. **Commit and push**
   - Commit script change, `package.json`/lockfile, recipe JSON updates, new WebP previews, removed old previews, `vite.config.ts` and spec updates; push so GitHub Pages picks up the new images.

## Verification

- Generated WebP files open, are 768x576, and look like editorial food photographs.
- No recipe references a missing or deleted image.
- `npm run typecheck`, `npm test`, `npm run build` pass.
- PWA precache still works offline for recipe images (or runtime caching covers them).

## Risks / Notes

- Z-Image-Turbo at 8 steps may need prompt tuning to avoid "CGI" or overly glossy looks; resolved in the test batch before bulk.
- Some recipe titles/descriptions are German; the prompt keeps them verbatim with English style keywords (same pattern the previous prompt used successfully).
- `sharp` adds a dev-only native dependency; acceptable for the asset pipeline, no runtime impact.

## Deferred

- Own food photos: can later be used directly as recipe images where a dish matches (via the Recipe Editor image upload or placing files in `public/media/recipes/`); real photos should take precedence over generated previews.
- A personal style LoRA: revisit after the photoreal baseline exists, only if a consistent personal kitchen/plate look is wanted; requires a training pipeline that is not covered here.
