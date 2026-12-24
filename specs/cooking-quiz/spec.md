# Spec: Cooking Quiz

## Purpose

The Cooking Quiz offers a playful, multiple-choice trivia game about the recipes, ingredients and tools in the Kochcraft catalog.

## Goals

- Give users a fun way to test and deepen their cooking knowledge.
- Use existing recipe, ingredient and equipment content, including preview images.
- Always offer multiple-choice answers with immediate feedback and a final score.

## Scope

In scope: a `/quiz` page reachable from a new header button, mixed trivia question types generated from the loaded recipe and catalog data, four-option multiple-choice answers, answer feedback with explanations, a ten-question round with score and best-score persistence.

Out of scope: user-authored quiz questions, online leaderboards, accounts, cross-device sync, recipe progress or rewards, and questions about menu planning.

## Functional Requirements

### Question types

- Image question with a recipe preview image: `Welches Gericht ist auf dem Bild zu sehen?` with recipe titles.
- Image question with an ingredient image: `Welche Zutat ist auf dem Bild zu sehen?` with ingredient names.
- Image question with an equipment image: `Welches Küchengerät ist auf dem Bild zu sehen?` with equipment names.
- Recipe ingredient question: shows recipe image and title and asks `Welche Zutat gehört in dieses Rezept?` with one recipe ingredient and three ingredients not used in the recipe.
- Recipe exclusion question: shows recipe image and title and asks `Welche Zutat gehört NICHT in dieses Rezept?` with three recipe ingredients and one ingredient not used in the recipe.
- Recipe equipment question: shows recipe image and title and asks `Welches Gerät wird für dieses Rezept benötigt?` with one required tool and three tools not used by the recipe.

### Round flow

- The quiz page starts with an intro showing the best score and a `Quiz starten` button.
- A round asks ten questions one after another, mixing question types and avoiding repeated anchors where possible.
- Every question shows four distinct options.
- Selecting an option locks the answer, marks the correct option green and a wrong choice red, shows a short German explanation and a `Nächste Frage` button.
- Large square or landscape images are shown above the question text or recipe focus.
- After the last question the result screen shows the score, the best score with a German comment and a `Nochmal spielen` button.

### Persistence

- The best score persists locally in the IndexedDB `settings` store under `quizBestScore`.
- The quiz works offline using the locally cached recipe and catalog data.

### Integration

- The header offers a new icon button labeled `Koch-Quiz` linking to `/quiz`.

## Success Criteria

- All six question types can appear and show unambiguous answers derived from real catalog data.
- Each round contains ten questions with four unique options and exactly one correct answer.
- Answers receive immediate visual feedback and explanations, and the final score is shown.
- The best score survives a reload; type check, tests and production build pass.
