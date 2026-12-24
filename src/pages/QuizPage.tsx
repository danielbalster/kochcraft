import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CheckIcon, QuestionIcon } from '../components/Icons';
import { getSetting, setSetting } from '../lib/db';
import { buildQuizRound, DEFAULT_QUIZ_LENGTH, type QuizQuestion } from '../lib/quiz';
import { assetUrl } from '../lib/recipes';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { useRecipes } from '../lib/useRecipes';

type QuizPhase = 'intro' | 'playing' | 'result';

function resultMessage(score: number, total: number): string {
  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) return 'Perfekt! Du kennst dich aus wie ein Profikoch.';
  if (ratio >= 0.8) return 'Stark! Fast alles richtig.';
  if (ratio >= 0.5) return 'Guter Anfang – weiter so!';
  return 'Noch Luft nach oben – probier es gleich nochmal.';
}

export function QuizPage() {
  const { recipes, loading: recipesLoading, failed: recipesFailed } = useRecipes();
  const { database, loading: databaseLoading, failed: databaseFailed } = useEditorDatabase();
  const [phase, setPhase] = useState<QuizPhase>('intro');
  const [round, setRound] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [bestLoaded, setBestLoaded] = useState(false);

  const loading = recipesLoading || databaseLoading;
  const failed = recipesFailed || databaseFailed;
  const ready = Boolean(recipes && database) && !loading && !failed;

  const source = useMemo(() => {
    if (!recipes || !database) return null;
    return {
      recipes,
      ingredients: database.ingredients,
      equipment: database.equipment,
    };
  }, [recipes, database]);

  useEffect(() => {
    let active = true;
    getSetting<number>('quizBestScore', 0)
      .then((value) => {
        if (!active) return;
        setBest(Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
        setBestLoaded(true);
      })
      .catch(() => {
        if (active) setBestLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const startRound = () => {
    if (!source) return;
    const questions = buildQuizRound(source, DEFAULT_QUIZ_LENGTH);
    setRound(questions);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setPhase(questions.length > 0 ? 'playing' : 'result');
  };

  const question = round[index];

  const chooseOption = (optionIndex: number) => {
    if (selected !== null || !question) return;
    setSelected(optionIndex);
    if (optionIndex === question.correctIndex) {
      setScore((value) => value + 1);
    }
  };

  const goNext = () => {
    if (selected === null) return;
    if (index + 1 >= round.length) {
      if (score > best) {
        setBest(score);
        void setSetting('quizBestScore', score);
      }
      setPhase('result');
      return;
    }
    setIndex((value) => value + 1);
    setSelected(null);
  };

  return (
    <div className="page page-quiz">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Koch-Quiz</span>
        <h1>Wie gut kennst du die Küche?</h1>
        <p>
          Zehn Fragen zu Rezepten, Zutaten und Geräten. Immer vier Antworten – nur eine stimmt. Tippe auf deine
          Wahl und lerne nebenbei etwas dazu.
        </p>
      </header>

      {loading ? <p className="status-note">Quiz wird vorbereitet ...</p> : null}
      {failed ? (
        <p className="status-note">
          Die Quizdaten konnten nicht geladen werden. Öffne die Startseite neu und versuche es noch einmal.
        </p>
      ) : null}

      {ready && phase === 'intro' ? (
        <section className="card quiz-panel quiz-intro">
          <span className="quiz-intro-mark" aria-hidden="true">
            <QuestionIcon width={34} height={34} />
          </span>
          <h2>Bereit für die Runde?</h2>
          <p>
            Gemischt aus Bilderrätseln, Zutatenfragen und Geräten. Besteht aus {DEFAULT_QUIZ_LENGTH} Fragen – ohne
            Zeitlimit.
          </p>
          {bestLoaded ? (
            <p className="quiz-best">
              {best > 0 ? `Dein Bestwert: ${best} von ${DEFAULT_QUIZ_LENGTH}` : 'Noch kein Bestwert – hol dir den ersten!'}
            </p>
          ) : null}
          <button type="button" className="button button-primary button-large" onClick={startRound}>
            Quiz starten
          </button>
        </section>
      ) : null}

      {ready && phase === 'playing' && question ? (
        <section className="card quiz-panel quiz-game" aria-live="polite">
          <div className="quiz-head">
            <span className="quiz-progress-label">
              Frage {index + 1} von {round.length}
            </span>
            <span className="pill pill-soft">Punkte: {score}</span>
          </div>
          <div className="quiz-progress" aria-hidden="true">
            <span style={{ width: `${((index + 1) / round.length) * 100}%` }} />
          </div>

          {question.image ? (
            <div className="quiz-image">
              <img src={assetUrl(question.image)} alt="" />
            </div>
          ) : null}

          {question.focus ? (
            <div className="quiz-focus">
              {question.focus.image ? (
                <img src={assetUrl(question.focus.image)} alt="" />
              ) : null}
              <div>
                <span className="eyebrow">Rezept</span>
                <h2>{question.focus.title}</h2>
              </div>
            </div>
          ) : null}

          <h2 className="quiz-prompt">{question.prompt}</h2>

          <div className="quiz-options" role="group" aria-label="Antwortmöglichkeiten">
            {question.options.map((option, optionIndex) => {
              const answered = selected !== null;
              const isCorrect = optionIndex === question.correctIndex;
              const isSelected = optionIndex === selected;
              const className = [
                'quiz-option',
                answered && isCorrect ? 'quiz-option-correct' : '',
                answered && isSelected && !isCorrect ? 'quiz-option-wrong' : '',
                answered && !isCorrect && !isSelected ? 'quiz-option-dimmed' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button
                  key={`${question.id}-${option}`}
                  type="button"
                  className={className}
                  onClick={() => chooseOption(optionIndex)}
                  disabled={answered}
                  aria-pressed={isSelected}
                >
                  <span className="quiz-option-index">{String.fromCharCode(65 + optionIndex)}</span>
                  <span className="quiz-option-label">{option}</span>
                  {answered && isCorrect ? <CheckIcon width={18} height={18} /> : null}
                </button>
              );
            })}
          </div>

          {selected !== null ? (
            <div className="quiz-feedback" role="status">
              <p className={selected === question.correctIndex ? 'quiz-feedback-correct' : 'quiz-feedback-wrong'}>
                {selected === question.correctIndex ? 'Richtig!' : `Leider falsch – richtig ist „${question.correctAnswer}“.`}
              </p>
              <p>{question.explanation}</p>
              <button type="button" className="button button-primary" onClick={goNext}>
                {index + 1 >= round.length ? 'Ergebnis ansehen' : 'Nächste Frage'}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {ready && phase === 'result' ? (
        <section className="card quiz-panel quiz-result">
          <span className="eyebrow">Runde beendet</span>
          <h2>
            {score} von {round.length} Punkten
          </h2>
          {round.length > 0 ? <p>{resultMessage(score, round.length)}</p> : <p>Gerade sind keine Quizfragen verfügbar.</p>}
          {bestLoaded ? <p className="quiz-best">Bestwert: {best} von {DEFAULT_QUIZ_LENGTH}</p> : null}
          <div className="button-row">
            <button type="button" className="button button-primary" onClick={startRound} disabled={!source}>
              Nochmal spielen
            </button>
            <Link to="/" className="button button-ghost">
              Zur Startseite
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
