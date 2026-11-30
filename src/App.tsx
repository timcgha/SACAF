import { useEffect, useMemo, useRef, useState } from "react";
import type { Answers, Score, View } from "./types";
import { Landing } from "./components/Landing";
import { Assessment } from "./components/Assessment";
import { Report } from "./components/Report";
import { Privacy } from "./components/Privacy";
import { answeredCount, isComplete } from "./lib/scoring";
import {
  clearAnswers,
  emptyAnswersFor,
  loadAnswers,
  normalizeLoadedAnswers,
  saveAnswers,
} from "./lib/storage";
import {
  clearReturnState,
  loadReturnState,
  saveReturnState,
} from "./lib/returnState";
import { ACTIVE_VERSION, assessmentData } from "./lib/versions";

const data = assessmentData();

function allowNaIds(): Set<number> {
  return new Set(data.questions.filter((q) => q.allowsNa).map((q) => q.id));
}

function loadAssessmentAnswers(): Answers {
  return normalizeLoadedAnswers(
    loadAnswers(ACTIVE_VERSION),
    data.questions.map((q) => q.id),
    allowNaIds(),
  );
}

function isPrivacyHash(): boolean {
  return window.location.hash === "#privacy";
}

export default function App() {
  const [view, setView] = useState<View>(() =>
    typeof window !== "undefined" && isPrivacyHash() ? "privacy" : "home",
  );
  const [answers, setAnswers] = useState<Answers>(() => loadAssessmentAnswers());
  const [index, setIndex] = useState(0);
  const viewRef = useRef(view);
  const indexRef = useRef(index);

  useEffect(() => {
    viewRef.current = view;
    indexRef.current = index;
  }, [view, index]);

  useEffect(() => {
    saveAnswers(answers, ACTIVE_VERSION);
  }, [answers]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    function restoreFromPrivacy() {
      const ret = loadReturnState();
      clearReturnState();
      setIndex(ret.index);
      setView(ret.view);
    }

    function syncFromHash() {
      if (isPrivacyHash()) {
        if (viewRef.current !== "privacy") {
          saveReturnState(viewRef.current, indexRef.current);
        }
        setView("privacy");
        return;
      }
      if (viewRef.current === "privacy") {
        restoreFromPrivacy();
      }
    }

    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const progressCount = useMemo(
    () => answeredCount(data.questions, answers),
    [answers],
  );
  const complete = useMemo(
    () => isComplete(data.questions, answers),
    [answers],
  );

  function setScore(questionId: number, score: Score) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        score,
        notes: prev[questionId]?.notes ?? "",
      },
    }));
  }

  function setNotes(questionId: number, notes: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        score: prev[questionId]?.score ?? null,
        notes,
      },
    }));
  }

  function startFresh() {
    clearAnswers(ACTIVE_VERSION);
    setAnswers(emptyAnswersFor(data.questions.map((q) => q.id)));
    setIndex(0);
    setView("assessment");
  }

  function continueAssessment() {
    const firstUnanswered = data.questions.findIndex(
      (q) => answers[q.id]?.score === null || answers[q.id]?.score === undefined,
    );
    setIndex(firstUnanswered === -1 ? 0 : firstUnanswered);
    setView("assessment");
  }

  function openPrivacy() {
    saveReturnState(view, index);
    if (isPrivacyHash()) {
      setView("privacy");
    } else {
      window.location.hash = "privacy";
    }
  }

  function leavePrivacy() {
    const ret = loadReturnState();
    clearReturnState();
    if (isPrivacyHash()) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    setIndex(ret.index);
    setView(ret.view);
  }

  function goHome() {
    if (isPrivacyHash()) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    clearReturnState();
    setView("home");
  }

  return (
    <div className={`app-shell${view === "assessment" ? " is-assessment" : ""}`}>
      <header className="topbar">
        <button
          type="button"
          className="brand-mark"
          onClick={goHome}
          aria-label="SACAF home"
        >
          <span className="brand-row">
            <span className="brand">SACAF</span>
            <span className="version">Beta {data.version}</span>
          </span>
          <span className="brand-full">
            Simple AI Cybersecurity Assessment Framework
          </span>
        </button>
        <div className="no-print topbar-actions">
          {view !== "assessment" && view !== "privacy" && (
            <button
              type="button"
              className="ghost-btn"
              onClick={progressCount > 0 ? continueAssessment : startFresh}
            >
              {progressCount > 0 ? "Assessment" : "Start"}
            </button>
          )}
          {complete && view !== "report" && view !== "privacy" && (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setView("report")}
            >
              Report
            </button>
          )}
        </div>
      </header>

      {view === "home" && (
        <Landing
          version={data.version}
          hasProgress={progressCount > 0}
          canViewReport={complete}
          onStart={startFresh}
          onContinue={continueAssessment}
          onViewReport={() => setView("report")}
          onOpenPrivacy={openPrivacy}
        />
      )}

      {view === "assessment" && (
        <Assessment
          data={data}
          answers={answers}
          index={index}
          onIndexChange={setIndex}
          onScore={setScore}
          onNotes={setNotes}
          onOpenReport={() => setView("report")}
        />
      )}

      {view === "report" && (
        <Report
          data={data}
          answers={answers}
          onEditAnswers={() => setView("assessment")}
          onReset={startFresh}
        />
      )}

      {view === "privacy" && <Privacy onBack={leavePrivacy} />}

      <footer className={`footer-note${view === "assessment" ? " is-compact" : ""}`}>
        {view !== "assessment" && (
          <span className="footer-info">
            Based on the Simple AI Cybersecurity Assessment Framework spreadsheet
            (Beta {data.version}). Created for informational self-assessment use.
          </span>
        )}
        <p className="footer-credit">
          <span>Created by Logan Simpson</span>
          <span className="footer-credit-item">
            <span className="footer-sep" aria-hidden="true">
              ·
            </span>
            <a
              href="https://leancyberadvisory.com/"
              className="footer-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              Lean Cyber Advisory
            </a>
          </span>
          <span className="footer-credit-item">
            <span className="footer-sep" aria-hidden="true">
              ·
            </span>
            <a
              href="#privacy"
              className="footer-link"
              onClick={(event) => {
                event.preventDefault();
                openPrivacy();
              }}
            >
              Privacy
            </a>
          </span>
        </p>
      </footer>
    </div>
  );
}
