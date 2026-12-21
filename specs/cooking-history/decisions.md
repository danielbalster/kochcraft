# Decisions: Cooking History

## D-001: Separate IndexedDB history store

Status: Accepted

Decision: Completed recipes and menus are stored as self-contained history entries in a dedicated IndexedDB `cookingHistory` store with an in-memory fallback. Each entry stores a snapshot of titles and references so the history remains readable when a recipe is later renamed or hidden.

Consequences: The feature requires a database version bump and does not depend on the user-content layer. History items keep stable ids for rating updates; recipe and menu links resolve against the current catalog.

## D-002: One recipe item per history entry

Status: Accepted

Decision: Recipe entries contain one item keyed by the recipe id. Menu entries contain one item per menu entry keyed by the menu entry id and carry the course title.

Consequences: Repeating the same recipe in multiple menu courses remains separately rateable, while single recipe completion maps directly to the recipe id.

## D-003: Record recipe completion once per cooking session

Status: Accepted

Decision: Cooking progress stores the created history entry id. Finishing the final step creates the entry, and reopening an already finished session without a stored id creates it once and persists the reference. Restarting cooking mode clears the reference.

Consequences: Reloading or revisiting the finished screen never duplicates history entries, while a deliberate restart records a new cooking.

## D-004: Menu completion requires all role tasks done and all dishes served

Status: Accepted

Decision: The shared menu role view records a menu history entry and replaces the task completion banner with a menu completion card once the started role has all tasks checked off and every menu dish is marked `Serviert`. The menu session stores the created history entry id and clears it on session reset.

Consequences: A partially served or unfinished menu does not enter the history, and the completion card offers a star rating for every dish of the menu.

## D-005: Five-star rating with zero as removal

Status: Accepted

Decision: Ratings use five stars storing integer values from 0 to 5. Clicking a star sets that count and clicking the active star resets the rating to 0.

Consequences: Zero stars is an explicit unrated state reachable with the same control, without a separate rating widget.

## D-006: Latest positive rating on recipe preview images

Status: Accepted

Decision: Recipe cards derive a per-recipe rating from the most recent history entry item with a positive rating and render it as a compact five-star badge at the top left of the preview image, opposite the favorite heart. All other history items stay visible in the history view.

Consequences: The preview stays uncluttered because unrated recipes show no badge, menu-cooked dishes contribute to recipe ratings, and rating changes propagate live to every card without additional storage.
