import { u } from "../lib/paths";
import type { Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { dueCount, mistakeIds, useStore, type State } from "../lib/store";
import { BankGate, LangToggle, LoopVideo, StreakChip, Track } from "./ui";

export function categoryStats(bank: Bank, s: State, cat: string) {
  const qs = bank.questions.filter((q) => q.category === cat);
  let right = 0;
  let wrong = 0;
  let seen = 0;
  let mastered = 0;
  for (const q of qs) {
    const c = s.cards[q.id];
    if (!c) continue;
    seen++;
    right += c.right;
    wrong += c.wrong;
    if (c.last === "right") mastered++;
  }
  const answers = right + wrong;
  const accuracy = answers ? right / answers : 0;
  return {
    total: qs.length,
    seen,
    mastered,
    accuracy,
    weak: answers >= 3 && accuracy < 0.6,
    done: qs.length > 0 && mastered === qs.length,
  };
}

function HomeView({ bank }: { bank: Bank }) {
  const s = useStore();
  const { lang, t } = useT();
  const last = bank.categories.find((c) => c.id === s.lastCategory) ?? bank.categories[0];
  const lastStats = categoryStats(bank, s, last.id);
  const started = Object.keys(s.cards).length > 0;
  const counts = [
    { label: t("answered"), value: Object.keys(s.cards).length, href: u("/progress/") },
    { label: t("mistakes"), value: mistakeIds(s).length, href: u("/mistakes/") },
    { label: t("flashcardsDue"), value: dueCount(s), href: u("/flashcards/") },
  ];
  const lastExam = s.exams[0];

  return (
    <div>
      <header className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] leading-[34px] font-extrabold">{t("greeting")}</h1>
          <p className="text-sm text-ink-2">{t("greetingSub")}</p>
        </div>
        <div className="flex items-center gap-2">
          <StreakChip />
          <LangToggle />
        </div>
      </header>

      <section className="card overflow-hidden">
        <LoopVideo height={150} className="lg:hidden bg-primary-soft" />
        <LoopVideo height={220} className="hidden lg:block bg-primary-soft" />
        <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-xs font-bold text-primary-edge">{started ? t("continueTitle") : t("continueStart")}</p>
            <h2 className="text-xl font-bold mt-0.5">{last[lang]}</h2>
            <div className="flex items-center gap-3 mt-3">
              <div className="flex-1">
                <Track value={lastStats.total ? lastStats.mastered / lastStats.total : 0} animate state={lastStats.done ? "done" : undefined} />
              </div>
              <span className="text-xs font-bold text-ink-2 tabular-nums">
                {lastStats.mastered}/{lastStats.total}
              </span>
            </div>
          </div>
          <a href={u(`/review/${last.id}/`)} className="btn btn-primary b3d sm:min-w-40">
            {started ? t("continueBtn") : t("startBtn")}
          </a>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 mt-4">
        {counts.map((c, i) => (
          <a key={c.label} href={c.href} className="card p-3 sm:p-4 hover:border-line-2 rise" style={{ animationDelay: `${i * 60}ms` }}>
            <p className="text-[28px] leading-[34px] font-extrabold tabular-nums">{c.value}</p>
            <p className="text-xs font-bold text-ink-2">{c.label}</p>
          </a>
        ))}
      </section>

      <h2 className="text-xl font-bold mt-8 mb-3">{t("categories")}</h2>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {bank.categories.map((c, i) => {
          const st = categoryStats(bank, s, c.id);
          return (
            <a key={c.id} href={u(`/review/${c.id}/`)} className="tile-ink b3d p-3 flex flex-col rise" style={{ animationDelay: `${120 + i * 70}ms` }}>
              <img src={u(`/illustrations/${c.illustration}`)} alt="" width={160} height={160} className="w-full max-w-[120px] mx-auto aspect-square" />
              <p className="font-bold text-sm sm:text-base mt-2 leading-tight min-h-10">{c[lang]}</p>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex-1">
                  <Track value={st.total ? st.mastered / st.total : 0} state={st.weak ? "weak" : st.done ? "done" : undefined} animate />
                </div>
                <span className="text-xs font-bold text-ink-2 tabular-nums">
                  {st.mastered}/{st.total}
                </span>
              </div>
              {st.weak && <span className="badge badge-weak self-start mt-2">{t("weak")}</span>}
            </a>
          );
        })}
      </section>

      <h2 className="text-xl font-bold mt-8 mb-3">{t("quickLinks")}</h2>
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <QuickLink href={u("/exam/")} icon="nav-exam" title={t("examTitle")} sub={lastExam ? `${t("examLast")}: ${lastExam.score}/${lastExam.total}` : t("examLinkSub")} />
        <QuickLink href={u("/study/")} icon="nav-study" title={t("studyTitle")} sub={t("studyLinkSub")} />
        <QuickLink href={u("/mistakes/")} icon="nav-mistakes" title={t("mistakesTitle")} sub={t("mistakesLinkSub")} />
        <QuickLink href={u("/signs/")} icon="nav-signs" title={t("signsLink")} sub={t("signsLinkSub")} />
      </section>
    </div>
  );
}

function QuickLink({ href, icon, title, sub }: { href: string; icon: string; title: string; sub: string }) {
  return (
    <a href={href} className="b3d bg-white rounded-[20px] p-4 flex items-center gap-3">
      <img src={u(`/icons/${icon}.svg`)} alt="" width={40} height={40} />
      <div>
        <p className="font-bold">{title}</p>
        <p className="text-sm text-ink-2">{sub}</p>
      </div>
    </a>
  );
}

export default function Home() {
  return <BankGate>{(bank) => <HomeView bank={bank} />}</BankGate>;
}
