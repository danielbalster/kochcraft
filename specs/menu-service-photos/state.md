# State: Menu Service Photos

Status: implemented
Approval: pending user approval

## Current State

- Menus attach multiple reference photos per dish entry inside a course with optional German arranging notes, edited in the entry settings (`Referenzfotos fürs Anrichten`) via camera capture or photo-library selection.
- Photos are validated, downscaled and compressed before local persistence; binary data lives in the dedicated `menuPhotos` IndexedDB store while menu entries store only photo ids and notes, with in-memory fallback.
- Entry cards show the reference-photo count; removing photos, entries, courses or menus cleans up stored photo data; duplicating a menu clones its photos into the new menu.
- The shared menu role view includes a dedicated `Service!` serving and decoration phase listing all courses and dishes with local photos, notes, dish labels, enlarged photo overlay, per-dish `Serviert` confirmations persisted in the role session and a German hint on QR-scanned devices without local photos.
- QR payload version 3 carries photo counts per dish entry; decoding remains compatible with version 2 payloads.
- Targeted tests in `tests/menu.test.ts` cover plan, scenario and payload photo-count propagation, version 2 compatibility, invalid photo counts and photo reference collection, cloning and cleanup helpers.
- Type check, tests and production build pass.

## Open Questions

- Collect user feedback on photo quality, number of photos per dish and the `Service!` layout on real phones.

## Next Steps

- Review the implementation and approve the feature.
- Test camera capture and the `Service!` phase on real Android and iOS phones.
