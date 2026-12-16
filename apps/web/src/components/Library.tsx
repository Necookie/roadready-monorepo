import { u } from "../lib/paths";
import type { Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { streak, useStore } from "../lib/store";
import { History } from "./Exam";
import { categoryStats } from "./Home";
import { BankGate, EmptyState, Flame, LangToggle, PageHeader, Track } from "./ui";

function SignsView({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const signs = bank.questions.filter((q) => q.sign);
  return (
    <div>
      <PageHeader title={t("signsTitle")} sub={t("signsSub")} right={<LangToggle />} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {signs.map((q, i) => (
          <article key={q.id} className="card p-4 flex gap-4 rise" style={{ animationDelay: `${i * 50}ms` }}>
            <img src={u(`/signs/${q.sign}`)} alt="" className="flex-none h-20 w-20 object-contain" />
            <div>
              <h2 className="font-bold leading-snug">{q.choices[q.answer][lang]}</h2>
              <p className="text-sm text-ink-2 mt-1">{q.choices[q.answer][lang === "tl" ? "en" : "tl"]}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Signs() {
  return <BankGate>{(bank) => <SignsView bank={bank} />}</BankGate>;
}

function ProgressView({ bank }: { bank: Bank }) {
  const s = useStore();
  const { lang, t } = useT();
  const answered = Object.keys(s.cards).length;
  const totals = Object.values(s.cards).reduce((a, c) => ({ right: a.right + c.right, all: a.all + c.right + c.wrong }), { right: 0, all: 0 });
  const stats = [
    { v: answered, l: t("answered") },
    { v: totals.all ? `${Math.round((totals.right / totals.all) * 100)}%` : "–", l: t("accuracy") },
    { v: streak(s.days), l: t("streakDays"), flame: true },
  ];
  return (
    <div className="max-w-3xl">
      <PageHeader title={t("progressTitle")} sub={t("progressSub")} right={<LangToggle />} />
      <section className="grid grid-cols-3 gap-3">
        {stats.map((x) => (
          <div key={x.l} className="card p-4">
            <p className="text-[28px] leading-[34px] font-extrabold tabular-nums flex items-center gap-1.5">
              {x.flame && <Flame size={24} />}
              {x.v}
            </p>
            <p className="text-xs font-bold text-ink-2">{x.l}</p>
          </div>
        ))}
      </section>

      <h2 className="text-xl font-bold mt-8 mb-3">{t("byCategory")}</h2>
      <section className="card p-5 flex flex-col gap-4">
        {bank.categories.map((c) => {
          const st = categoryStats(bank, s, c.id);
          const state = st.weak ? "weak" : st.done ? "done" : undefined;
          return (
            <a key={c.id} href={u(`/review/${c.id}/`)} className="block">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="flex-1 font-bold text-sm">{c[lang]}</span>
                {st.weak && <span className="badge badge-weak">{t("weak")}</span>}
                <span className="text-sm font-bold tabular-nums text-ink-2">
                  {st.mastered}/{st.total}
                </span>
              </div>
              <Track value={st.total ? st.mastered / st.total : 0} state={state} animate />
            </a>
          );
        })}
      </section>

      {s.exams.length ? (
        <History records={s.exams} />
      ) : (
        <div className="mt-8">
          <EmptyState
            img={u("/illustrations/empty-clear-road.svg")}
            title={t("examHistory")}
            sub={t("noExams")}
            action={
              <a className="btn btn-primary b3d" href={u("/exam/")}>
                {t("examTitle")}
              </a>
            }
          />
        </div>
      )}
    </div>
  );
}

export function Progress() {
  return <BankGate>{(bank) => <ProgressView bank={bank} />}</BankGate>;
}
