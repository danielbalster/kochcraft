# Technical Design: Cooking Quiz

## Architecture / Data

- `src/lib/quiz.ts` defines `QuizQuestion`, `QuizQuestionKind` and `buildQuizRound(source, count, rng)`.
- The source accepts minimal recipe, ingredient and equipment shapes, so tests can pass plain fixtures and the page passes effective user-content-aware data.
- Question kinds: `recipe-image`, `ingredient-image`, `equipment-image`, `ingredient-in`, `ingredient-out`, `equipment-required`.
- Options are built from unique normalized names plus three random distractors; the correct answer is placed at a random index.
- A shuffled deck of question kinds keeps rounds varied; per-kind used sets avoid repeated anchors, with fallback to reuse only when a pool is exhausted.

## Helpers and Components

- `src/pages/QuizPage.tsx` loads data through `useRecipes()` and `useEditorDatabase()`.
- A small seeded helper picks random anchors and distractors; the default RNG is `Math.random`.
- `QuestionIcon` in `src/components/Icons.tsx` marks the header shortcut.
- Answer feedback uses computed option classes (`quiz-option-correct`, `quiz-option-wrong`, `quiz-option-dimmed`).

## Screens and Interactions

- Intro view: eyebrow, heading, description, best score and `Quiz starten`.
- Playing view: progress (`Frage X von 10`), score badge, optional image or recipe focus with image and title, prompt, four option buttons, answer feedback and `Nächste Frage`.
- Result view: score, personal feedback, best score, `Nochmal spielen` and home link.
- Selecting an option locks the question; the correct option is highlighted, wrong selections are marked red and the explanation is announced in a status region.

## Persistence

- Best score is loaded with `getSetting<number>('quizBestScore', 0)` and saved with `setSetting('quizBestScore', score)` when a new best is reached.

## Styles

- Global styles add `.page-quiz`, `.quiz-panel`, `.quiz-options`, `.quiz-option` and state variants, `.quiz-feedback`, `.quiz-image` and `.quiz-focus` in bright and dark themes.

## Verification

- `tests/quiz.test.ts` checks round length, unique options, valid correct indexes, ingredient inclusion/exclusion correctness and determinism with a seeded RNG.
