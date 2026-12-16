import { u } from "../lib/paths";
import { useEffect, useMemo, useRef, useState } from "react";
import { inOrder, shuffle, type Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { saveExam, useStore, type ExamRecord } from "../lib/store";
import { Mark, QuestionView } from "./Question";
import { BankGate, LangToggle, PageHeader, Track } from "./ui";

const SESSION_KEY = "rr:exam";

type Session = {
  id: string;
  passPercent: number;
  startedAt: number;
  deadline: number;
  items: { id: string; order: number[] }[];
  picks: Record<string, number>;
  current: number;
};

const readSession = (): Session | null => {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
};
const writeSession = (s: Session | null) => {
  try {
    if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {}
};

const PRESET_KEY = "rr:preset";

/* ---------- Setup ---------- */

function SetupView({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const s = useStore();
  const [presetId, setPresetId] = useState(() => {
    try {
      return localStorage.getItem(PRESET_KEY) ?? bank.exam.presets[0].id;
    } catch {
      return bank.exam.presets[0].id;
    }
  });
  const preset = bank.exam.presets.find((p) => p.id === presetId) ?? bank.exam.presets[0];
  const n = Math.min(preset.questionCount, bank.questions.length);
  const choose = (id: string) => {
    setPresetId(id);
    try {
      localStorage.setItem(PRESET_KEY, id);
    } catch {}
  };
  const start = () => {
    const now = Date.now();
    // Spread questions across categories, then mix.
    const byCat = bank.categories.map((c) => shuffle(bank.questions.filter((q) => q.category === c.id)));
    const picked: typeof bank.questions = [];
    for (let i = 0; picked.length < n; i++) byCat.forEach((list) => list[i] && picked.length < n && picked.push(list[i]));
    writeSession({
      id: now.toString(36),
      passPercent: preset.passPercent,
      startedAt: now,
      deadline: now + preset.timeLimitMinutes * 60_000,
      items: shuffle(picked).map((q) => ({ id: q.id, order: inOrder(q.choices.length) })),
      picks: {},
      current: 0,
    });
    location.href = u("/exam/run/");
  };
  const facts = [
    { v: n, l: t("examItems") },
    { v: preset.timeLimitMinutes, l: t("examMinutes") },
    { v: `${Math.ceil((n * preset.passPercent) / 100)}/${n}`, l: t("examPass") },
  ];
  return (
    <div className="max-w-2xl">
      <PageHeader title={t("examTitle")} sub={t("examSub")} right={<LangToggle />} />
      <div className="grid grid-cols-2 gap-3 mb-4" role="radiogroup" aria-label={t("examType")}>
        {bank.exam.presets.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === preset.id}
            onClick={() => choose(p.id)}
            className="option b3d !block text-left"
            data-state={p.id === preset.id ? "selected" : "default"}
          >
            <span className="block font-bold">{p[lang]}</span>
            <span className="block text-sm text-ink-2 font-medium">
              {p.questionCount} {t("examItems")} · {p.timeLimitMinutes} {t("examMinutes")}
            </span>
          </button>
        ))}
      </div>
      <section className="card p-6">
        <div className="grid grid-cols-3 gap-3">
          {facts.map((f) => (
            <div key={f.l} className="text-center">
              <p className="text-[28px] leading-[34px] font-extrabold tabular-nums">{f.v}</p>
              <p className="text-xs font-bold text-ink-2">{f.l}</p>
            </div>
          ))}
        </div>
        {n < preset.questionCount && <p className="text-sm text-ink-2 mt-5">{t("examFewer", { n })}</p>}
        {!bank.exam.confirmed && <p className="text-xs text-ink-3 mt-2">{t("examUnconfirmed")}</p>}
        <button className="btn btn-primary b3d w-full mt-6" onClick={start}>
          {t("examStart")}
        </button>
      </section>
      {s.exams.length > 0 && <History records={s.exams.slice(0, 5)} />}
    </div>
  );
}

export function ExamSetup() {
  return <BankGate>{(bank) => <SetupView bank={bank} />}</BankGate>;
}

export function History({ records }: { records: ExamRecord[] }) {
  const { lang, t } = useT();
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold mb-3">{t("examHistory")}</h2>
      <div className="card divide-y-2 divide-line">
        {records.map((r) => (
          <a key={r.id} href={u(`/exam/result/?id=${r.id}`)} className="flex items-center gap-3 p-4 hover:bg-page">
            <span className="flex-1 text-sm text-ink-2">
              {new Date(r.at).toLocaleDateString(lang === "tl" ? "fil-PH" : "en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
            </span>
            <span className="font-bold tabular-nums">
              {r.score}/{r.total}
            </span>
            <span className={`badge ${r.passed ? "badge-pass" : "badge-fail"}`}>{r.passed ? t("passed") : t("failed")}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ---------- Runner ---------- */

const fmt = (ms: number) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

function RunView({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const [session, setSession] = useState<Session | null>(readSession);
  const [now, setNow] = useState(Date.now());
  const submitted = useRef(false);
  const [asking, setAsking] = useState(0);
  const byId = useMemo(() => new Map(bank.questions.map((q) => [q.id, q])), [bank]);

  useEffect(() => {
    if (!session) location.replace(u("/exam/"));
  }, [session]);

  const update = (fn: (s: Session) => Session) =>
    setSession((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      writeSession(next);
      return next;
    });

  const submit = (force = false) => {
    if (!session || submitted.current) return;
    const unanswered = session.items.filter((i) => session.picks[i.id] === undefined).length;
    if (!force && unanswered) return setAsking(unanswered);
    submitted.current = true;
    const perCat: ExamRecord["perCat"] = {};
    const results = session.items.map((it) => {
      const q = byId.get(it.id)!;
      const correct = session.picks[it.id] === q.answer;
      const pc = (perCat[q.category] ??= { right: 0, total: 0 });
      pc.total++;
      if (correct) pc.right++;
      return { id: it.id, correct };
    });
    const score = results.filter((r) => r.correct).length;
    const total = results.length;
    const rec: ExamRecord = {
      id: session.id,
      at: Date.now(),
      durationSec: Math.round((Date.now() - session.startedAt) / 1000),
      total,
      score,
      passPercent: session.passPercent ?? 75,
      passed: score / total >= (session.passPercent ?? 75) / 100,
      perCat,
      items: session.items.map((it) => ({ id: it.id, picked: session.picks[it.id] ?? null })),
    };
    saveExam(rec, results);
    writeSession(null);
    location.replace(u(`/exam/result/?id=${rec.id}`));
  };

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = session ? session.deadline - now : 0;
  useEffect(() => {
    if (session && left <= 0) submit(true);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!session || e.metaKey || e.ctrlKey || e.altKey) return;
      const it = session.items[session.current];
      const n = Number(e.key) || "abcd".indexOf(e.key.toLowerCase()) + 1;
      if (n >= 1 && n <= it.order.length) update((s) => ({ ...s, picks: { ...s.picks, [it.id]: it.order[n - 1] } }));
      if (e.key === "ArrowRight") update((s) => ({ ...s, current: Math.min(s.items.length - 1, s.current + 1) }));
      if (e.key === "ArrowLeft") update((s) => ({ ...s, current: Math.max(0, s.current - 1) }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!session) return null;
  const it = session.items[session.current];
  const q = byId.get(it.id);
  if (!q) return null;
  const answered = Object.keys(session.picks).length;
  const last = session.current === session.items.length - 1;
  const low = left < 5 * 60_000;

  return (
    <div className="max-w-5xl mx-auto lg:grid lg:grid-cols-[1fr_260px] lg:gap-8 pb-10">
      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1">
            <p className="text-xs font-bold text-ink-2 mb-1.5">
              {t("examTitle")} · {session.current + 1}/{session.items.length}
            </p>
            <Track value={answered / session.items.length} />
          </div>
          <span className={`chip border-2 tabular-nums ${low ? "border-bad text-bad" : "border-line"}`} aria-label={t("timeLeft")}>
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.4" />
              <path d="M12 9v4l2.5 2M9 2h6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            {fmt(left)}
          </span>
          <LangToggle />
        </div>

        <QuestionView
          q={q}
          lang={lang}
          order={it.order}
          picked={session.picks[it.id] ?? null}
          revealed={false}
          onPick={(i) => update((s) => ({ ...s, picks: { ...s.picks, [it.id]: i } }))}
        />

        <div className="mt-6 flex gap-3">
          <button className="btn btn-secondary b3d" disabled={session.current === 0} onClick={() => update((s) => ({ ...s, current: s.current - 1 }))}>
            {t("prev")}
          </button>
          <div className="flex-1" />
          {last ? (
            <button className="btn btn-primary b3d min-w-40" onClick={() => submit()}>
              {t("submit")}
            </button>
          ) : (
            <button className="btn btn-primary b3d min-w-40" onClick={() => update((s) => ({ ...s, current: s.current + 1 }))}>
              {t("next")}
            </button>
          )}
        </div>
      </div>

      {asking > 0 && (
        <div className="fixed inset-0 z-50 bg-ink/40 flex items-end sm:items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="sheet bg-white rounded-[20px] p-6 w-full max-w-sm">
            <p className="font-bold">{t("submitConfirm", { n: asking })}</p>
            <div className="mt-5 flex gap-3">
              <button className="btn btn-secondary b3d flex-1" onClick={() => setAsking(0)} autoFocus>
                {t("prev")}
              </button>
              <button className="btn btn-primary b3d flex-1" onClick={() => submit(true)}>
                {t("submit")}
              </button>
            </div>
          </div>
        </div>
      )}

      <aside className="mt-8 lg:mt-0">
        <div className="card p-4 lg:sticky lg:top-6">
          <p className="text-xs font-bold text-ink-2 mb-3">{t("allQuestions")}</p>
          <div className="grid grid-cols-8 lg:grid-cols-5 gap-2">
            {session.items.map((x, i) => {
              const done = session.picks[x.id] !== undefined;
              const cur = i === session.current;
              return (
                <button
                  key={x.id}
                  onClick={() => update((s) => ({ ...s, current: i }))}
                  className={`h-9 rounded-lg text-xs font-bold tabular-nums border-2 ${
                    done ? "bg-primary border-primary text-white" : "bg-white border-line text-ink-2"
                  } ${cur ? "ring-2 ring-offset-2 ring-primary" : ""}`}
                  aria-current={cur ? "step" : undefined}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button className="btn btn-secondary b3d w-full mt-4" onClick={() => submit()}>
            {t("submit")}
          </button>
        </div>
      </aside>
    </div>
  );
}

export function ExamRun() {
  return <BankGate>{(bank) => <RunView bank={bank} />}</BankGate>;
}

/* ---------- Result ---------- */

function useCountUp(target: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(target);
    const start = performance.now();
    let raf = 0;
    const tick = (time: number) => {
      const p = Math.min(1, (time - start) / 1200);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

function ResultView({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const s = useStore();
  const id = new URLSearchParams(location.search).get("id");
  const rec = s.exams.find((r) => r.id === id) ?? (id ? undefined : s.exams[0]);
  const shown = useCountUp(rec?.score ?? 0);
  const [reviewAll, setReviewAll] = useState(false);
  const byId = useMemo(() => new Map(bank.questions.map((q) => [q.id, q])), [bank]);

  if (!rec)
    return (
      <div className="card p-8 text-center">
        <p className="text-ink-2">{t("notFound")}</p>
        <a className="btn btn-primary b3d mt-4" href={u("/exam/")}>
          {t("examTitle")}
        </a>
      </div>
    );

  const pct = Math.round((rec.score / rec.total) * 100);
  const wrong = rec.items.filter((it) => byId.get(it.id) && it.picked !== byId.get(it.id)!.answer);
  const shownItems = reviewAll ? rec.items.filter((it) => byId.get(it.id)) : wrong;

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("resultTitle")} right={<LangToggle />} />
      <section className="card bg-primary-soft p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="flex-1 text-center sm:text-left">
          <span className={`badge ${rec.passed ? "badge-pass" : "badge-fail"}`}>{rec.passed ? t("passed") : t("failed")}</span>
          <p className="text-[56px] leading-[60px] font-extrabold tabular-nums mt-2">
            {shown}
            <span className="text-2xl text-ink-2">/{rec.total}</span>
          </p>
          <p className="text-sm font-bold text-ink-2">
            {pct}% · {t("examPass")} {rec.passPercent}%
          </p>
          <p className="text-sm text-ink-2 mt-2">{rec.passed ? t("passedSub") : t("failedSub")}</p>
        </div>
        {rec.passed && <img src={u("/illustrations/result-pass.svg")} alt="" width={220} height={156} className="stamp" />}
      </section>

      <h2 className="text-xl font-bold mt-8 mb-3">{t("byCategory")}</h2>
      <section className="card p-5 flex flex-col gap-4">
        {bank.categories
          .filter((c) => rec.perCat[c.id])
          .map((c, i) => {
            const pc = rec.perCat[c.id];
            const ratio = pc.right / pc.total;
            const state = ratio === 1 ? "done" : ratio < 0.6 ? "weak" : undefined;
            return (
              <div key={c.id} className="rise" style={{ animationDelay: `${200 + i * 120}ms` }}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="flex-1 font-bold text-sm">{c[lang]}</span>
                  {state === "weak" && <span className="badge badge-weak">{t("weak")}</span>}
                  {state === "done" && <Mark ok size={18} />}
                  <span className="text-sm font-bold tabular-nums text-ink-2">
                    {pc.right}/{pc.total}
                  </span>
                </div>
                <Track value={ratio} state={state} animate />
              </div>
            );
          })}
      </section>

      <div className="flex items-center justify-between mt-8 mb-3 gap-3">
        <h2 className="text-xl font-bold">
          {reviewAll ? t("reviewAll") : `${t("yourMistakes")} (${wrong.length})`}
        </h2>
        <button type="button" className="link text-sm" onClick={() => setReviewAll((v) => !v)}>
          {reviewAll ? t("reviewMistakesOnly") : t("reviewAll")}
        </button>
      </div>
      {shownItems.length > 0 && (
        <>
          <section className="flex flex-col gap-3">
            {shownItems.map((it) => {
              const q = byId.get(it.id)!;
              const ok = it.picked === q.answer;
              return (
                <details key={it.id} className="card p-4 group">
                  <summary className="cursor-pointer list-none flex gap-3 items-start">
                    <Mark ok={ok} size={20} />
                    {q.sign && <img src={u(`/signs/${q.sign}`)} alt="" className="h-10 w-10 object-contain" />}
                    <span className="flex-1 font-bold">{q.stem[lang]}</span>
                    <span className="text-xs font-bold text-primary group-open:hidden">{t("why")}</span>
                  </summary>
                  <div className="mt-3 text-sm flex flex-col gap-1.5">
                    <p className={ok ? "text-good-ink" : "text-bad-edge"}>
                      <span className="font-bold">{t("yourAnswer")}:</span> {it.picked === null ? t("noAnswer") : q.choices[it.picked][lang]}
                    </p>
                    <p className="text-good-ink">
                      <span className="font-bold">{t("rightAnswer")}:</span> {q.choices[q.answer][lang]}
                    </p>
                    {q.explanation && <p className="text-ink-2">{q.explanation[lang]}</p>}
                  </div>
                </details>
              );
            })}
          </section>
        </>
      )}

      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        {wrong.length > 0 && (
          <a className="btn btn-primary b3d" href={u("/mistakes/")}>
            {t("retryMistakes")}
          </a>
        )}
        <a className="btn btn-secondary b3d" href={u("/exam/")}>
          {t("newExam")}
        </a>
      </div>
    </div>
  );
}

export function ExamResult() {
  return <BankGate>{(bank) => <ResultView bank={bank} />}</BankGate>;
}
