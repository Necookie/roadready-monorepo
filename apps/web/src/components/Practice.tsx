import { u } from "../lib/paths";
import { useEffect, useMemo, useState } from "react";
import { inOrder, type Question } from "../lib/bank";
import { useT } from "../lib/i18n";
import { recordAnswer } from "../lib/store";
import { Mark, QuestionView } from "./Question";
import { Track } from "./ui";

type Props = { questions: Question[]; title: string; backHref: string; onRestart?: () => void };

/** Answer one question at a time with instant feedback. Used by the reviewer and Mistakes. */
export function Practice({ questions, title, backHref, onRestart }: Props) {
  const { lang, t } = useT();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [rightCount, setRightCount] = useState(0);
  const q = questions[idx];
  const order = useMemo(() => (q ? inOrder(q.choices.length) : []), [q]);
  const done = idx >= questions.length;
  const correct = q && picked === q.answer;

  const check = () => {
    if (picked === null || revealed || !q) return;
    setRevealed(true);
    recordAnswer(q.id, picked === q.answer);
    if (picked === q.answer) setRightCount((n) => n + 1);
  };
  const next = () => {
    setIdx((i) => i + 1);
    setPicked(null);
    setRevealed(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter" && (e.target as HTMLElement)?.closest?.("button, a")) return;
      const n = Number(e.key) || "abcd".indexOf(e.key.toLowerCase()) + 1;
      if (!revealed && n >= 1 && n <= order.length) setPicked(order[n - 1]);
      if (e.key === "Enter") {
        e.preventDefault();
        revealed ? next() : check();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (done)
    return (
      <div className="card p-8 text-center max-w-lg mx-auto rise">
        <img src={u("/illustrations/result-pass.svg")} alt="" width={220} height={156} className="mx-auto stamp" />
        <h1 className="text-[28px] leading-[34px] font-extrabold mt-4">{t("setDone")}</h1>
        <p className="text-ink-2 mt-2">
          {rightCount}/{questions.length} {t("correctOf")}
        </p>
        <p className="text-sm text-ink-3 mt-1">{t("setDoneSub")}</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button className="btn btn-primary b3d" onClick={() => (onRestart ? onRestart() : location.reload())}>
            {t("again")}
          </button>
          <a className="btn btn-secondary b3d" href={backHref}>
            {t("backToReview")}
          </a>
        </div>
      </div>
    );

  return (
    <div className="max-w-2xl mx-auto pb-64">
      <div className="flex items-center gap-3 mb-6">
        <a href={backHref} className="w-10 h-10 grid place-items-center rounded-full text-ink-2 hover:bg-line" aria-label={t("close")}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </a>
        <div className="flex-1">
          <p className="text-xs font-bold text-ink-2 mb-1.5">{title}</p>
          <Track value={(idx + (revealed ? 1 : 0)) / questions.length} />
        </div>
        <span className="text-sm font-bold text-ink-2 tabular-nums">
          {idx + 1}/{questions.length}
        </span>
      </div>

      <QuestionView q={q} lang={lang} order={order} picked={picked} revealed={revealed} onPick={setPicked} />

      {!revealed && (
        <div className="mt-6 flex gap-3 justify-end">
          <button className="btn btn-secondary b3d hidden sm:inline-flex" onClick={next}>
            {t("skip")}
          </button>
          <button className="btn btn-primary b3d flex-1 sm:flex-none sm:min-w-40" disabled={picked === null} onClick={check}>
            {t("check")}
          </button>
        </div>
      )}

      {revealed && (
        <div className={`sheet fixed inset-x-0 bottom-0 lg:left-(--sidebar-w) z-40 rounded-t-[20px] p-5 pb-8 ${correct ? "bg-good-soft" : "bg-bad-soft"}`} role="status">
          <div className="max-w-2xl mx-auto">
              <div className="flex items-center gap-2">
                <Mark ok={!!correct} size={28} />
                <h3 className={`text-xl font-extrabold ${correct ? "text-good-ink" : "text-bad-edge"}`}>{correct ? t("right") : t("wrong")}</h3>
              </div>
              {!correct && (
                <p className="mt-2 text-sm">
                  <span className="font-bold">{t("rightAnswer")}:</span> {q.choices[q.answer][lang]}
                </p>
              )}
              {q.explanation && <p className="mt-2 text-sm text-ink-2">{q.explanation[lang]}</p>}
              <button className={`btn b3d w-full mt-4 ${correct ? "btn-good" : "btn-bad"}`} onClick={next} autoFocus>
                {idx + 1 === questions.length ? t("finish") : t("next")}
              </button>
          </div>
        </div>
      )}
    </div>
  );
}
