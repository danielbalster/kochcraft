# Decisions: Recipe Editor

## D-001: Editor lives inside the same PWA

Status: Accepted

Decision: Provide the recipe editor as a route in the existing application rather than a separate project.

Consequences: The editor shares types, helpers, styling, storage and deployment, and it works under the same GitHub Pages URL and offline cache.

## D-002: Structured forms over raw JSON

Status: Accepted

Decision: Edit recipes through structured German forms for each recipe section instead of a raw JSON text area.

Consequences: Authors get guided input, validation and image handling without needing to know the schema syntax.

## D-003: Drafts in IndexedDB with image blobs

Status: Accepted

Decision: Store editor drafts and uploaded image blobs in the existing recipe draft IndexedDB store.

Consequences: Drafts survive reloads and work offline; no server storage is required.

## D-004: File-based export workflow

Status: Accepted

Decision: Export downloads the recipe JSON and individual image files using the static catalog conventions, and import reads recipe JSON files.

Consequences: Publishing stays transparent through the repository: JSON goes to the recipe data directory and images go to the media directory, tracked by git.

## D-005: Shared schema and types

Status: Accepted

Decision: The editor reuses the recipe types and validation logic used by the app.

Consequences: Exported recipes stay compatible with the catalog and cooking flow.

## D-006: Validation before export

Status: Accepted

Decision: Validate required fields, unique ids, phase references and numeric values before allowing export, with German messages.

Consequences: Incomplete or inconsistent recipes are caught before they reach the recipe database.

## D-007: Stable image file names

Status: Accepted

Decision: Assign exported images deterministic relative paths derived from the recipe id and image file name.

Consequences: Recipe JSON references remain portable and can be committed alongside the recipe file.

## D-008: German editor interface

Status: Accepted

Decision: All editor labels, validation messages and actions are German.

Consequences: The editor follows the same language policy as the rest of the application.
