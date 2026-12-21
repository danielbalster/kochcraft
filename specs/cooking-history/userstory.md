# User Story: Cooking History

## US-1: Rate a recipe after cooking

As a cook, I want to rate a finished recipe with up to five stars on the completion screen so that I remember how it turned out.

Acceptance criteria:
- The recipe completion screen shows a five-star rating control with a German prompt.
- Clicking a star saves that rating; clicking the active star clears it to zero.
- The saved rating is shown again when reopening the finished screen.
- Finishing the recipe adds it to the cooking history.

## US-2: Review cooked recipes and menus

As a cook, I want a history of completed dishes and menus so that I can see what I cooked and when.

Acceptance criteria:
- `/verlauf` lists completed recipes and menus newest first with date and time.
- Recipe entries link to the recipe; menu entries link to the menu and list each dish with a recipe link.
- Ratings are shown and can be changed directly in the history.
- An empty history shows a German hint on how to create the first entry.
- The header and home page link to the history view.

## US-3: Complete a menu and rate its dishes

As a cook, I want a completed menu recorded in the history and its dishes rateable.

Acceptance criteria:
- A menu completion is recorded when all role tasks are done and every dish is marked as served.
- The completion card lists each dish with a five-star rating control.
- Reloading the completion screen does not duplicate the history entry.
- Restarting the menu session allows a new completion entry later.

## US-4: See ratings on recipe previews

As a cook, I want to see the saved rating on a recipe's preview image so that I can recognize well-rated recipes while browsing.

Acceptance criteria:
- Recipe cards show a five-star badge on the preview image when the recipe has a rating.
- The badge reflects the newest positive rating for the recipe, including from completed menus.
- Recipes without a rating show no badge.
- Editing or clearing the rating updates the badge immediately.
