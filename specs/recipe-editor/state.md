# State: Recipe Editor

Status: implemented
Approval: pending user approval

## Current State

- Recipe editor workspace is implemented at `/editor` with navigation entry in the application header.
- Drafts load from and save to the `recipeDrafts` IndexedDB store, including uploaded image blobs.
- Draft list supports create, open, duplicate, delete, catalog recipe loading and JSON import.
- Structured forms cover basics, media, ingredients, equipment, phases, preparation, steps, variants and Food Compiler authoring.
- Image upload, preview, removal, missing-image placeholders and stable export file names are implemented.
- German validation reports issues inline per section and summarizes them before export.
- Recipe JSON export, individual image downloads and a copyable index entry are implemented.

## Open Questions

- None.

## Next Steps

- User reviews the implemented Recipe Editor, including compiler authoring.
- Approve the feature or request changes.
