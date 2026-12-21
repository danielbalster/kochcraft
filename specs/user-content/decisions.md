# Decisions: User Content

## D-001: Dedicated user content layer in IndexedDB

Status: Accepted

Decision: Store user-created, overridden and deleted content for recipes and all reference databases in a dedicated user content document in IndexedDB, separate from the project master files.

Consequences: Project master data is always fetched from the app deployment, user work stays local and offline-capable, and the layer can be reviewed, exported and imported as one unit.

## D-002: Unified coverage of recipes and all databases

Status: Accepted

Decision: The layer covers recipes plus ingredients, equipment, processings, units and allergens with the same new/modified/deleted semantics.

Consequences: Every project content type behaves consistently, and the existing editor database merge logic is unified under the active user content layer instead of maintaining two different override mechanisms.

## D-003: Explicit apply from drafts

Status: Accepted

Decision: Recipe drafts remain a staging workspace. An explicit `Übernehmen` action applies a draft as a new user recipe or as an override when its id matches a project recipe; `Duplizieren` creates a new id.

Consequences: Users can prepare and validate recipes before they affect the live app, and the difference between overriding an existing recipe and creating a new one stays explicit.

## D-004: Blocking reference protection for deletions

Status: Accepted

Decision: Deleting or hiding any item first checks all effective content for references. If references exist, the deletion is blocked and a warning lists every referencing item with an action to open it.

Consequences: No dangling references are created and the app never shows broken recipes or catalog entries. Hiding a widely referenced project item requires cutting or deleting the referencing items first.

## D-005: Delete overrides by reverting

Status: Accepted

Decision: Removing a user override restores the project item; deleting a new user item removes it; deleting a project item stores a deletion flag that hides it.

Consequences: Users always have a clean way back to project content without touching project files.

## D-006: Project updates keep the user layer and branch on conflict

Status: Accepted

Decision: On project updates, the user content and the project master are reconciled by id and base signature. Unchanged project items stay overridden. If both project and user changed an item, the updated project item keeps the original id and the user's modified copy is branched to a new id with a variant suffix. New user items colliding with new project ids are branched as well.

Consequences: Project updates can never silently overwrite user work, and conflicts stay usable as separate user items instead of being discarded or replacing project content.

## D-007: Hard schema conflicts discard user modifications after warning

Status: Accepted

Decision: The project manifest carries a content schema version. When the project schema version is incompatible with the user content schema version, incompatible modifications are not migrated. The app warns with an affected-items list and offers export before discarding them on confirmation.

Consequences: Schema changes stay tractable and the user layer never runs with stale shapes; users can still preserve their work as an export before the loss.

## D-008: Single portable JSON with embedded media

Status: Accepted

Decision: Export modifications as one JSON document (`kochcraft-user-content`) containing all new, modified and deleted entries and embedded compressed media.

Consequences: Modifications can be shared through any file transfer, imported on another device without a media bundle, and merged with the same branch-on-conflict rules as the existing database exchange.

## D-009: Modifications overview in the editor

Status: Accepted

Decision: Provide a `Meine Änderungen` view in the editor listing all new, modified and deleted entries across recipes and databases with filtering, search, open, remove, revert and restore actions.

Consequences: Users can audit and manage everything they changed in one place rather than hunting through separate editor views.

## D-010: Resolution layer consumed by all screens

Status: Accepted

Decision: Introduce a shared resolution layer that combines project master data and user content into effective recipes and an effective editor database, and route all catalog, cooking, menu, assistant and info consumers through it.

Consequences: New and modified content appears everywhere automatically, hidden content disappears everywhere, and consumers do not need feature-specific override logic.

## D-011: Subtle markers for user content

Status: Accepted

Decision: Lists and detail views mark user content subtly in German with `Eigene` for new items and `Geändert` for overrides.

Consequences: Users can recognize personalized content without altering the layout or behavior of project content.

## D-012: Extend the machine interface

Status: Accepted

Decision: Expose the user content layer through a `userContent` group on `window.kochcraft` alongside the existing groups.

Consequences: AI agents and automation can inspect and manage modifications, run reconciliation and exchange the modification document through the same browser interface.
