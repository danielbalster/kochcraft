# User Story: Menu Service Photos

## US-1: Attach plating reference photos to a dish

As a home cook, I want to attach camera photos or existing images to a dish in a menu course so that I have visual references for plating it later.

Acceptance criteria:
- Expanding a menu entry shows `Referenzfotos fürs Anrichten` with `Foto aufnehmen` and `Fotos wählen`.
- Multiple photos can be attached to each dish entry; each photo has an optional note for arranging and decorating.
- Photos are compressed and persisted locally with the menu; they survive a reload.
- Removing a photo, removing the dish, removing the course or deleting the menu removes the stored photo data.
- Duplicating a menu copies its reference photos to the copy.
- Entry cards show how many reference photos are attached.

## US-2: Arrange and serve dishes with the Service! phase

As a cook or assistant at serving time, I want a dedicated `Service!` section that shows every course and dish with its reference photos so that I can arrange and decorate each plate before delivering it.

Acceptance criteria:
- The shared role view shows a prominent `Service!` section covering all courses and dishes in menu order.
- Each dish shows its course, recipe title, portions, dish labels, reference photos and optional photo notes on the device that owns the menu.
- Tapping a photo opens an enlarged view.
- Each dish has a `Serviert` confirmation that persists in the local role session and resets with `Neu starten`.
- The `Service!` section is a preview before START and interactive after START, without changing the scheduled tasks.

## US-3: Use reference photos with QR-scanned assistant phones

As a master chef handing out role QR codes, I want the QR handoff to remain scannable while assistant phones still know when reference photos exist.

Acceptance criteria:
- The QR payload carries the photo count per dish and remains compatible with the previous payload version.
- On a QR-scanned phone without local photos, each dish with reference photos shows a German hint that the photos are available on the device with the menu.
- Photos are never embedded in the QR payload and QR codes stay usable.
