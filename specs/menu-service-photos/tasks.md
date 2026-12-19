# Tasks: Menu Service Photos

## Specification

- [x] Run questionnaire and record decisions.
- [x] Write all six feature documents.
- [x] Register the feature in `specs/README.md` and `HANDOVER.md`.

## Implementation

- [x] Extend types with `MenuPhotoRef`, `MenuEntry.photos`, `MenuPhotoRecord`, photo counts on plan/scenario/payload entries and `MenuRoleSession.servedEntryIds`.
- [x] Add the `menuPhotos` store and CRUD helpers with in-memory fallback in `src/lib/db.ts`.
- [x] Implement `src/lib/menuPhotos.ts` with photo validation, downscaling/compression, storage, listing, cleanup, cloning and loading helpers.
- [x] Add the reference-photo editor to expanded menu entries with camera and photo-library inputs, thumbnails, notes, remove actions and German error messages.
- [x] Show reference-photo counts on entry cards and clean up stored photos when photos, entries, courses or menus are removed.
- [x] Clone reference photos when duplicating a menu and delete them when deleting a menu.
- [x] Carry photo counts in menu plan, scenario and QR payload version 3 with backward-compatible decoding of version 2.
- [x] Add the `Service!` phase to the shared menu role view with courses, dishes, photos, notes, enlarged photo overlay, QR-device hint and persistent `Serviert` confirmations.
- [x] Add German styles for photo management and the `Service!` phase in both themes.
- [x] Add targeted tests for payload photo-count round-trip, version 2 compatibility, plan/scenario photo counts and photo helpers.
- [x] Run type check, tests and production build; update state and request user review.
