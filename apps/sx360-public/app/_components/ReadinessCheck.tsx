"use client";

import { useMemo, useRef, useState } from "react";
import TrackedLink from "./TrackedLink";
import styles from "../campaign.module.css";
import { contextQaUrl } from "@/lib/site";
import {
  BASELINE_EXPERIMENT,
  type FunnelTouchpoint,
} from "@/lib/funnel";
import { trackFunnelEvent } from "@/lib/funnel-client";

const checks = [
  {
    id: "profiles",
    label: "Profile coverage",
    question: "Do regressions run under every release-critical user profile?",
    action: "Add at least one restricted persona alongside the happy path.",
  },
  {
    id: "persisted",
    label: "Persisted state",
    question: "Do assertions verify Salesforce records, not only UI messages?",
    action: "Pair UI checks with API or SOQL persisted-state assertions.",
  },
  {
    id: "drift",
    label: "Environment drift",
    question: "Do you compare sandbox, UAT, and production configuration?",
    action: "Inventory labels, layouts, permissions, and picklist drift.",
  },
  {
    id: "cleanup",
    label: "Safe cleanup",
    question: "Can synthetic records be identified and removed after failure?",
    action: "Use isolated test data and a reviewed best-effort cleanup policy.",
  },
  {
    id: "preview",
    label: "Release preview",
    question: "Do critical flows run in a preview org before each release?",
    action: "Add a preview-org gate for the workflows tied to revenue.",
  },
] as const;

const touchpoints = {
  started: {
    eventName: "readiness_started",
    placement: "home.readiness",
    assetId: "salesforce-test-readiness-check",
    assetVersion: "1.0.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  completed: {
    eventName: "readiness_completed",
    placement: "home.readiness.result",
    assetId: "salesforce-test-readiness-check",
    assetVersion: "1.0.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  demo: {
    eventName: "demo_click",
    placement: "home.readiness.result_cta",
    assetId: "salesforce-test-readiness-check",
    assetVersion: "1.0.0",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

export default function ReadinessCheck({
  initialLocation,
}: {
  initialLocation: string;
}) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const startedTracked = useRef(false);
  const completedTracked = useRef(false);
  const firstAnswer = useRef<HTMLButtonElement>(null);
  const complete = Object.keys(answers).length === checks.length;
  const score = Object.values(answers).filter(Boolean).length;
  const percentage = Math.round((score / checks.length) * 100);

  const result = useMemo(() => {
    if (!complete) return null;
    if (score === checks.length) {
      return {
        label: "Strong release controls",
        body: "Your foundations are in place. Use the asset to challenge bindings, persona coverage, and cleanup in an approved sandbox.",
      };
    }
    if (score >= 3) {
      return {
        label: "Some preventable release risk",
        body: "Your suite has useful controls, but the unchecked areas can still hide permission, persistence, or environment regressions.",
      };
    }
    return {
      label: "High maintenance exposure",
      body: "Start with one revenue-critical workflow, prove persisted state, and add a repeatable preview-org release gate.",
    };
  }, [complete, score]);

  function answer(checkId: string, value: boolean) {
    if (!startedTracked.current) {
      startedTracked.current = true;
      void trackFunnelEvent(touchpoints.started);
    }

    setAnswers((current) => {
      const next = { ...current, [checkId]: value };
      if (
        !completedTracked.current &&
        Object.keys(next).length === checks.length
      ) {
        completedTracked.current = true;
        void trackFunnelEvent(touchpoints.completed);
      }
      return next;
    });
  }

  function restart() {
    setAnswers({});
    startedTracked.current = false;
    completedTracked.current = false;
    firstAnswer.current?.focus();
  }

  return (
    <div className={styles.readinessCard}>
      <div className={styles.readinessTop}>
        <div>
          <p className={styles.eyebrow}>2-minute self-check</p>
          <h3>How release-ready is your Salesforce test suite?</h3>
        </div>
        <div className={styles.score} aria-live="polite">
          <strong>{complete ? `${percentage}%` : `${score}/5`}</strong>
          <span>{complete ? "ready controls" : "answered yes"}</span>
        </div>
      </div>

      <div className={styles.checkList}>
        {checks.map((check, index) => (
          <div className={styles.checkRow} key={check.id}>
            <span className={styles.checkNumber}>0{index + 1}</span>
            <div>
              <strong>{check.label}</strong>
              <p>{check.question}</p>
            </div>
            <div
              className={styles.toggleGroup}
              aria-label={check.question}
              role="group"
            >
              {([true, false] as const).map((value) => (
                <button
                  aria-pressed={answers[check.id] === value}
                  className={
                    answers[check.id] === value ? styles.toggleActive : ""
                  }
                  key={String(value)}
                  onClick={() => answer(check.id, value)}
                  ref={index === 0 && value ? firstAnswer : undefined}
                  type="button"
                >
                  {value ? "Yes" : "No"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {result ? (
        <div className={styles.readinessResult} aria-live="polite">
          <div>
            <span>Readiness result</span>
            <h4>{result.label}</h4>
            <p>{result.body}</p>
          </div>
          <ul>
            {checks
              .filter((check) => !answers[check.id])
              .slice(0, 3)
              .map((check) => (
                <li key={check.id}>{check.action}</li>
              ))}
          </ul>
          <div className={styles.readinessResultActions}>
            <TrackedLink
              className={styles.textLinkLight}
              href={contextQaUrl("demo", "readiness_result")}
              initialLocation={initialLocation}
              measurement={touchpoints.demo}
            >
              Bring the gaps to a 30-minute demo <span aria-hidden>↗</span>
            </TrackedLink>
            <button
              className={styles.readinessRestart}
              onClick={restart}
              type="button"
            >
              Restart the self-check
            </button>
          </div>
        </div>
      ) : (
        <p className={styles.readinessHint}>
          Answer all five to get a practical next step. Your answers stay in
          this browser; if you allow anonymous analytics, this self-check sends
          only start and completion milestones.
        </p>
      )}
    </div>
  );
}
