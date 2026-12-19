# Decisions: Menu Service Photos

## D-001: Photos belong to dish entries and can be multiple

Status: Accepted

Decision: Reference photos are attached per recipe entry inside a menu course, not per course. Each entry stores an ordered list of photos with an optional note per photo.

Consequences: Photos follow their dish when it is moved to another course, are removed with the dish, and match the per-dish customization and dish-label model. A course can contain several dishes, each with its own plating references.

## D-002: Camera and photo library, compressed into a dedicated store

Status: Accepted

Decision: Photo management offers both camera capture and photo-library selection through file inputs. Added images are downscaled and compressed before persistence. Menu entries store only photo ids and notes; the image data lives in a separate `menuPhotos` IndexedDB store.

Consequences: Menus stay small, the existing menu document and QR encoding stay lean, and local storage holds mobile-appropriate image sizes without a backend. Removing references cleans up stored photo records.

## D-003: Photos stay on the device that owns the menu

Status: Accepted

Decision: Photos are not embedded in the menu QR payload. The payload carries only the photo count per entry so scanned devices can show a hint. Local role views on the device that owns the menu load photos from IndexedDB by menu id and entry id. The payload version is bumped and the decoder remains compatible with the previous version.

Consequences: QR codes remain scannable and existing offline handoff behavior is preserved. QR-scanned assistant phones show a clear German hint instead of broken images; the Chef device and local role views show the full reference photos. Photo notes travel with the local photos only.

## D-004: Dedicated Service! phase with per-dish confirmation

Status: Accepted

Decision: The shared menu role view includes a dedicated `Service!` section representing the final serving and decoration phase. It lists every course and dish with its reference photos and provides a local `Serviert` toggle per dish stored in the role session.

Consequences: Plating references are grouped where they help at serving time without adding scheduled tasks or altering the backward plan. Confirmations stay local to each device and reset with the role session.

## D-005: Optional note per photo

Status: Accepted

Decision: Every reference photo can carry an optional short German note for arranging and decorating. Notes are edited in the menu entry settings and shown with their photo in the `Service!` phase.

Consequences: Users can explain plating details in words next to the visual reference without forcing a note on every photo.
