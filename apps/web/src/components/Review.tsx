import { u } from "../lib/paths";
import { useEffect, useMemo, useState } from "react";
import { shuffle, type Bank, type Question } from "../lib/bank";
import { useT } from "../lib/i18n";
import { getState, mistakeIds, setLastCategory, useStore, type State } from "../lib/store";
import { categoryStats } from "./Home";
import { Practice } from "./Practice";
import { BankGate, EmptyState, LangToggle, PageHeader, Track } from "./ui";

/** Unanswered first, then missed, then the rest by due date. */
function practiceOrder(qs: Question[], s: State) {
  const rank = (q: Question) => {
    const c = s.cards[q.id];
    if (!c) return 0;
    if (c.last === "wrong") return 1;
    return 2 + c.due / 1e13;
  };
  return shuffle(qs).sort((a, b) => rank(a) - rank(b));
}

function HubView({ bank }: { bank: Bank }) {
  const s = useStore();
  const { lang, t } = useT();
  return (
    <div>
      <PageHeader title={t("reviewTitle")} sub={t("reviewSub")} right={<LangToggle />} />
      <div className="grid sm:grid-cols-2 gap-3">
        {bank.categories.map((c, i) => {
          const st = categoryStats(bank, s, c.id);
          return (
            <a key={c.id} href={u(`/review/${c.id}/`)} className="tile-ink b3d p-4 flex items-center gap-4 rise" style={{ animationDelay: `${i * 70}ms` }}>
              <img src={u(`/illustrations/${c.illustration}`)} alt="" width={88} height={88} />
              <div className="flex-1">
                <p className="font-bold">{c[lang]}</p>
                <p className="text-sm text-ink-2">
                  {st.total} {t("ofQuestions")}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex-1">
                    <Track value={st.total ? st.mastered / st.total : 0} state={st.weak ? "weak" : st.done ? "done" : undefined} animate />
                  </div>
                  <span className="text-xs font-bold text-ink-2 tabular-nums">
                    {st.mastered}/{st.total}
                  </span>
                </div>
                {st.weak && <span className="badge badge-weak mt-2">{t("weak")}</span>}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function ReviewHub() {
  return <BankGate>{(bank) => <HubView bank={bank} />}</BankGate>;
}

function CategoryRun({ bank, category }: { bank: Bank; category: string }) {
  const { lang } = useT();
  const [round, setRound] = useState(0);
  const cat = bank.categories.find((c) => c.id === category);
  useEffect(() => setLastCategory(category), [category]);
  const qs = useMemo(() => {
    return practiceOrder(
      bank.questions.filter((q) => q.category === category),
      getState(),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, category, round]);
  if (!cat) return null;
  return <Practice key={round} questions={qs} title={cat[lang]} backHref={u("/review/")} onRestart={() => setRound((r) => r + 1)} />;
}

export function ReviewCategory({ category }: { category: string }) {
  return <BankGate>{(bank) => <CategoryRun bank={bank} category={category} />}</BankGate>;
}

function MistakesRun({ bank }: { bank: Bank }) {
  const { t } = useT();
  const [round, setRound] = useState(0);
  const qs = useMemo(() => {
    const ids = new Set(mistakeIds(getState()));
    return shuffle(bank.questions.filter((q) => ids.has(q.id)));
  }, [bank, round]);
  if (!qs.length)
    return (
      <div>
        <PageHeader title={t("mistakesTitle")} sub={t("mistakesSub")} />
        <EmptyState
          img={u("/illustrations/empty-clear-road.svg")}
          title={t("noMistakes")}
          sub={t("noMistakesSub")}
          action={
            <a className="btn btn-primary b3d" href={u("/review/")}>
              {t("reviewTitle")}
            </a>
          }
        />
      </div>
    );
  return <Practice key={round} questions={qs} title={t("mistakesTitle")} backHref="/" onRestart={() => setRound((r) => r + 1)} />;
}

export function Mistakes() {
  return <BankGate>{(bank) => <MistakesRun bank={bank} />}</BankGate>;
}
