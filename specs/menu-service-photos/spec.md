# Spec: Menu Service Photos

## Purpose

Menus can carry reference photos for how each dish should look when it is plated. The photos help arrange and decorate plates and are shown in a dedicated serving and decoration phase (`Service!`) of the shared menu role view when dishes are finally delivered.

## Goals

- Let users attach multiple reference photos to each dish entry within a menu course (`Gang`).
- Let each photo carry an optional short German note for arranging and decorating.
- Capture photos with the device camera or pick existing images from the photo library.
- Store photos locally with the menu without bloating the menu document or QR payload.
- Present every course and dish with its reference photos in a dedicated `Service!` phase of the menu role view, with a local `Serviert` confirmation per dish.
- Keep scanned assistant phones usable by showing that reference photos exist on the Chef device.
- Keep the feature offline-capable, German, mobile-first and consistent across both themes.

## Scope

In scope: per-entry reference photos on menus, camera capture and photo-library selection, optional per-photo note, local compressed photo storage with the menu, photo cleanup on removal and menu deletion, photo cloning on menu duplication, photo overview in menu entry settings, dedicated `Service!` serving and decoration phase in the shared menu role view with per-dish `Serviert` confirmation and local session persistence, photo count in the versioned menu QR payload, hint for QR-scanned assistant devices without local photos, styling for both themes and targeted tests.

Out of scope: photo editing, cropping, filters or drawing annotations, video references, sharing or exporting photos, photo upload to a backend, cross-device photo transfer, embedding full photos in QR codes, adding plating tasks to the backward time plan or changing scheduling, and global guest lists independent of menu entries.

## Functional Requirements

### Reference photo management

- Every recipe entry inside a menu course can hold multiple reference photos for that specific dish.
- The expanded entry settings (`Einstellungen & Anpassungen`) contain a `Referenzfotos fürs Anrichten` section listing the entry's photos with thumbnails, optional note fields and `Foto entfernen` actions.
- `Foto aufnehmen` opens the device camera where supported; `Fotos wählen` selects one or more existing images from the device.
- Each photo has an optional German note such as a short arranging or decorating instruction; the note appears alongside the photo in the `Service!` phase.
- Added photos are downscaled and compressed before local storage; a photo that cannot be read or saved produces a German error message.
- The entry card shows how many reference photos are attached to the dish.
- Removing a photo, a dish entry, a course or a menu removes its stored photo data; duplicating a menu clones its photos into the new menu.

### Service phase

- The shared menu role view shows a prominent `Service!` section for the serving and decoration phase, covering every course in menu order and every dish entry in that course.
- Each dish in the `Service!` section shows its course, recipe title, portions, any dish labels and its reference photos with their optional notes.
- Photos are shown clearly enough for plating on mobile screens; tapping a photo opens an enlarged view.
- Each dish has a `Serviert` confirmation that toggles the dish's served state; confirmations are local to the device and role session, persist across reloads and reset with `Neu starten`.
- The `Service!` section is visible as a preview before START; confirmations become active after START.
- The `Service!` phase does not add tasks to the backward time plan or change scheduling.
- On a device that owns the menu, the `Service!` section loads the stored photos from the local menu data. On a QR-scanned assistant device without the menu's local photos, each dish that has reference photos shows a German hint that the reference photos are available on the device with the menu.

### QR handoff and payload

- The menu QR payload carries the photo count per dish entry so scanned assistant devices know which dishes have reference photos.
- The payload version is bumped while decode still accepts the previous payload version with zero photo counts for backward compatibility.
- Photos themselves are never embedded in the QR payload; local role views on the device that owns the menu load them from IndexedDB by menu id and entry id.

### Persistence and constraints

- Photo binary data is stored in a dedicated IndexedDB object store with in-memory fallback following the existing database pattern; menu entries store only photo ids and notes.
- Menu photo records remain local to the browser profile that created them and survive reloads.
- Existing menus without photos continue to load and plan unchanged.
- All user-facing labels, placeholders and errors are German; screens are mobile-first and usable in bright and dark themes.
- The feature works offline after the app has loaded and needs no backend or inter-device sync.

## Success Criteria

- A user opens a menu entry, takes or picks several photos and attaches an optional note to each; the photos and notes persist after reload.
- The entry card indicates the attached reference photos, and removing a photo or deleting the entry removes its stored data.
- The shared menu role view shows the `Service!` section with all courses and dishes, displays the stored photos and notes on the device with the menu, and offers per-dish `Serviert` confirmations that persist in the role session.
- A phone that opens a QR code shows the `Service!` section with a hint on dishes that have reference photos, while the QR code stays scannable.
- Duplicating a menu copies its reference photos to the copy.
- All screens remain readable on narrow mobile screens in both themes and all texts are German.
