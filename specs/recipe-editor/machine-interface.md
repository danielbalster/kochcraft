# Machine Interface: Recipe Editor

The browser exposes an asynchronous API at `window.kochcraft` once the app has started. It is intended for AI agents and automation working with the editor data through browser evaluation.

## Discovery

```js
await window.kochcraft.help()
```

`help()` returns short method descriptions and the import/export format name.

## Databases

All data is stored in IndexedDB (`kochcraft`, store `editorDatabase`, key `main`).

```js
const db = await window.kochcraft.database.get()
await window.kochcraft.database.list('ingredients')
await window.kochcraft.database.list('ingredients', { dietary: ['vegan', 'halal'] })
await window.kochcraft.database.upsert('ingredients', { name: 'Kurkuma', category: 'Gewürze', defaultUnit: 'TL' })
await window.kochcraft.database.upsert('ingredients', { id: 'salz', background: 'Neuer Hintergrund' })
await window.kochcraft.database.remove('processing', 'roh')
await window.kochcraft.database.merge({ ingredients: [{ id: 'salz', name: 'Meersalz' }] })
const json = await window.kochcraft.database.exportJson()
const summary = await window.kochcraft.database.importJson(json)
```

Collections: `ingredients`, `equipment`, `processing`, `units`.

- `upsert(collection, item)` creates an item when no id is present and generates its id. With an existing id it patches the stored item; fields that are not passed stay intact.
- `merge(data)` and `importJson(json)` merge by id. New items are added, identical items stay unchanged, and same-id conflicts keep the local item and add the incoming item as `<id>-variante-<n>` with `branchedFrom` set to the original id.
- The return value of `merge` is a `MergeSummary`: `{ added, updated, unchanged, branched }`; `branched` lists entries as `<collection>/<branchId>`.

## Catalog recipes

```js
await window.kochcraft.recipes.list({ search: 'pizza', category: 'italian', tag: 'Vegetarisch' })
await window.kochcraft.recipes.list({ dietary: ['vegetarian', 'kosher'] })
await window.kochcraft.recipes.get('pizza')
```

`category` accepts a category id, German label or tag name. `tag` matches a recipe tag ignoring case and accents. `search` uses the same normalized token search as the app. `dietary` accepts `vegan`, `vegetarian`, `halal` and `kosher` and applies the same strict AND filtering as the app; unverified or false flags exclude the recipe.

## Global dietary filters

```js
await window.kochcraft.filters.get()
await window.kochcraft.filters.set(['vegan', 'halal'])
await window.kochcraft.filters.clear()
```

The global filter persists in the `settings` store under `dietaryFilters` and is shared with the open app UI.

Ingredient database entries include boolean `vegan`, `vegetarian`, `halal` and `kosher` fields; equipment entries include `hygiene`.

## Drafts

```js
const drafts = await window.kochcraft.drafts.list()
const draft = await window.kochcraft.drafts.create({ title: 'Neues Rezept', description: 'Beschreibung' })
await window.kochcraft.drafts.save({ ...draft, recipe: { ...draft.recipe, title: 'Geändert' } })
await window.kochcraft.drafts.exportJson(draft.id)
await window.kochcraft.drafts.delete(draft.id)
```

Drafts are stored in the `recipeDrafts` IndexedDB store. `create(partialRecipe)` fills defaults and generates a recipe id when none is passed. `save(draft)` replaces the draft and updates `updatedAt`.

## Validation

```js
const issues = await window.kochcraft.validate(recipe)
```

Returns the same German `ValidationIssue[]` list used by the editor, including equipment checks against the current local equipment database.

## Events

Mutating calls dispatch browser events after persisting:

- `kochcraft:database-changed` after database changes
- `kochcraft:drafts-changed` after draft changes

An open editor listens to these events and reloads its state.

## Exchange Format

Database export format name: `kochcraft-editor-database`.

```json
{
  "format": "kochcraft-editor-database",
  "schemaVersion": 1,
  "seedVersion": "2026-12-19.1",
  "exportedAt": "2026-12-19T10:00:00.000Z",
  "ingredients": [],
  "equipment": [],
  "processing": [],
  "units": []
}
```

Imported documents may contain any subset of the four collections. Items are normalized on import; ingredient entries accept `id`, `name`, `category`, `defaultUnit`, `preparation`, `storage`, `stock`, `freshness`, `cooling`, `nutrition`, `allergies`, `background` and `tags`. Missing ids are generated.
