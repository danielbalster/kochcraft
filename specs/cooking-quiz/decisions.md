# Decisions: Cooking Quiz

## D-001: Generate questions from existing catalog data
Status: Accepted

Decision: Build all quiz questions at runtime from the effective recipes, ingredients and equipment instead of maintaining a separate question database.

Consequences: New recipes and catalog entries automatically become quiz material; question generation must filter ambiguous or incomplete entries such as missing images or duplicate names.

## D-002: Fixed four options and single round length
Status: Accepted

Decision: Every question offers four unique options and a round is ten questions long.

Consequences: Consistent mobile layout and quick play sessions; distractors are sampled from the same collection and exclude the correct answer by normalized name.

## D-003: Local best score only
Status: Accepted

Decision: Store only the best score locally in the IndexedDB `settings` store under `quizBestScore`.

Consequences: No accounts or backend; best score is device-local and part of the existing offline settings storage.
