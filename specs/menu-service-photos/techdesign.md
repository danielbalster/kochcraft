# Technical Design: Menu Service Photos

## Architecture / Data

### Types (`src/lib/types.ts`)

- `MenuPhotoRef`: `id`, optional `note` (German arranging or decorating note).
- `MenuEntry`: add optional `photos?: MenuPhotoRef[]` and an internal optional `photoCount?: number` used when a menu is rebuilt from a scenario without local photo records.
- `MenuPhotoRecord`: `id`, `menuId`, `blob` (compressed image data), `mimeType`, `createdAt`.
- `MenuPlanEntry`: add `photoCount: number` derived from the saved entry photos or scenario photo count.
- `MenuScenarioEntry` and `MenuPayloadEntry`: add optional `photoCount?: number`.
- `MenuRoleSession`: add optional `servedEntryIds?: string[]` for local `Serviert` confirmations.

### Photo helpers (`src/lib/menuPhotos.ts`)

- `newMenuPhotoId()`: generates a unique photo id.
- `prepareMenuPhoto(file)`: reads an image file with `createImageBitmap` or an image element, downscales it to a mobile-friendly maximum edge, compresses it to JPEG/WebP via canvas and returns `{ blob, mimeType }`; rejects unsupported or unreadable files with a German error code.
- `addMenuPhoto(menuId, file)`: prepares and stores a new `MenuPhotoRecord`, returning the photo reference for the menu entry.
- `getMenuPhoto(id)`, `putMenuPhoto(record)`, `listMenuPhotos(menuId)`, `deleteMenuPhoto(id)`, `deleteMenuPhotosForMenu(menuId)`: CRUD helpers over the `menuPhotos` store with in-memory fallback.
- `cloneMenuPhotos(sourceMenuId, targetMenuId, photos)`: copies stored photo records to new photo ids for a duplicated menu and returns the cloned `MenuPhotoRef` list.
- `removeUnreferencedMenuPhotos(menuId, menu)`: deletes stored photo records whose ids are no longer referenced by any entry of the menu.
- `useMenuPhotos(menuId)`: optional loading hook returning photo records and object URLs for the local menu with URL cleanup on unmount or menu change.

### Persistence (`src/lib/db.ts`)

- Bump the `kochcraft` database version; add the `menuPhotos` object store keyed by photo id, with records carrying `menuId` for listing and cleanup.
- Mirror existing store helpers with in-memory `Map` fallback.
- Stored photo records are not part of the `Menu` document; menus continue to persist in the existing `menus` store.

### Plan, scenario and payload (`src/lib/menus.ts`, `src/lib/menuPayload.ts`)

- `buildMenuPlan` sets `photoCount` on each plan entry from the saved entry photos or from the scenario entry's photo count.
- `menuScenarioFromMenu` / `menuFromScenario` carry `photoCount` for entries without needing photo ids or notes in the scenario.
- Payload version increments to 3. The compact entry tuple gains the photo count as an additional element; entries without photos omit or zero the count compactly.
- `decodeMenuPayload` accepts version 3 and the previous version 2 payloads, defaulting `photoCount` to zero for older payloads; validation rejects non-numeric or negative photo counts.

### Components and helpers

- `src/lib/menuPhotos.ts` — photo preparation, storage, cloning, cleanup and loading helpers.
- `src/pages/MenuPage.tsx` — `Referenzfotos fürs Anrichten` group in `EntryConfig` with `Foto aufnehmen` and `Fotos wählen` file inputs, thumbnail grid, note inputs and remove actions; photo-count indicator on entry cards; cleanup when photos, entries, courses or menus are removed.
- `src/pages/MenusPage.tsx` — duplicating a menu clones its photos with new ids and a new menu id; deleting a menu deletes its stored photos.
- `src/components/MenuRoleView.tsx` — `Service!` section listing all courses and dishes with photos, notes, dish labels, per-dish `Serviert` toggle and QR-device hint; enlarged photo overlay on tap.

## Screens and Interactions

- Entry settings show the reference-photo group below the existing configuration and customization sections. Camera and library inputs accept images; successful adds appear immediately as thumbnails with note fields. Failed reads show a German error message in the group.
- Entry cards show `Referenzfotos: N` when photos are attached.
- The shared role view shows the `Service!` section with a clear heading and a dish list grouped in course order. Dishes on a device with local photos show a responsive photo grid with notes; tapping a photo opens an overlay with the enlarged image and note. Dishes on a QR-scanned device without local photos show `Referenzfotos auf dem Gerät mit dem Menü verfügbar.`
- Before START, the `Service!` section previews dishes and photos with disabled confirmations. After START, `Serviert` toggles persist in the role session; `Neu starten` resets them.
- If a menu is duplicated, the copy's photo references point to separately stored photo records; removing the copy's photos or deleting the copy does not affect the original menu.
- All visible text is German; styles use existing CSS custom properties for bright and dark themes and mobile-first layouts.

## Verification

- Targeted tests cover payload version 3 photo-count round-trip, version 2 backward decode with zero photo counts, plan and scenario photo-count propagation, and photo reference cloning or cleanup pure helpers where testable in Node.
- Run `npm run typecheck`, `npm test` and `npm run build`.
