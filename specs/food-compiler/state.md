# State: Food Compiler

Status: implemented
Approval: pending user approval

## Current State

- Specification direction was approved by the user before implementation.
- Recipe schema, selection compilation, persisted selection and flow integration are implemented.
- Recipe detail page shows the German configurator with guidance, presets, slots and compiled summary.
- Fourteen German seed compiler recipes are available: Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote, Sushi, Hefebrot Grundrezept (Brot backen), Couscous-Salat, Auflauf, Flammkuchen, Tapas-Platte and Gulasch, extended with cuisine-specific options and presets.
- The Tapas-Platte compiler combines two to five tapas options (Patatas bravas, Tortilla, Albóndigas, Gambas al ajillo, Pimientos de Padrón, Croquetas de jamón, Pan con tomate, Aceitunas, Queso manchego, Dátiles con bacon, Champiñones al ajillo, Escalivada) with optional extras and curated presets.
- The Gulasch compiler combines a meat slot (Rind, Schwein, Wildschwein, Reh, Hirsch, Lamm and Seitan), a paprika/tomatoes/tomato-mark/prunes/almonds slot, a deglazing liquid slot (water with vinegar, red wine, beef broth, dark beer, vegetable broth) and a side dish slot (potatoes, dumplings, bread, noodles), with presets for the famous European variations (ungarisch, Csabai, Erdäpfelgulasch, Gulaschsuppe, Reh- and Hirschgulasch, Wildschweingulasch mit Bier, Lamm mit Pflaumen und Mandeln and vegetarisch). Wild meat options carry marinating prep requirements and longer braising steps.
- The new goulash ingredients (Rindergulasch, Schweinenacken, Wildschwein, Rehfleisch, Hirschfleisch, Lammfleisch, Rotwein, Rinderbrühe, Tomatenmark, getrocknete Pflaumen) are full catalog entries with knowledge fields and dietary flags.
- Recipe Editor includes compiler authoring and compiler validation.
- Active global dietary filters disable incompatible options and presets and filter stored selections with compatible-default fallback.
- Targeted compiler tests, type check and production build pass; the goulash preview image generation is pending free GPU memory.

## Open Questions

- None.

## Next Steps

- Refine compiler slots, presets and seed recipes on request.
