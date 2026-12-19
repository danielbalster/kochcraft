# State: Dietary Filters

Status: implemented
Approval: pending user approval

## Current State

- All catalog ingredients and all recipe and compiler option ingredients carry explicit vegan, vegetarian, halal and kosher flags.
- A persisted global multi-select filter bar for Vegan, Vegetarisch, Halal and Kosher is available on the home page, ingredient check-in and recipe detail mismatch notice.
- Home search, category counts, category browsing, daily suggestion and discovery carousel apply the strict filter.
- Recipe cards and recipe detail show dietary badges; the check-in page filters ingredients, hides affected sub-recipe references and shows badges plus an unverified marker.
- Compiler options and presets incompatible with the active filter are disabled; stored selections drop incompatible options with compatible-default fallback.
- The editor database list filters ingredients strictly and ingredient forms edit flags in the database and recipe editors.
- The machine interface exposes `filters.get/set/clear` and `dietary` filters for recipes and database ingredients.
- Equipment catalog entries carry hygiene notes and general hygiene rules are shown on the equipment screen.
- Type check, tests and production build pass.

## Open Questions

- Review individual dietary classifications on request, especially animal-rennet cheeses, wine-derived vinegars, Worcestersauce and processed alternatives.

## Next Steps

- User reviews the dietary filter and hygiene behavior.
- Approve the feature or request classification or UI adjustments.
