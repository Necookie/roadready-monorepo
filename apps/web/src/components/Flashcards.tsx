import { u } from "../lib/paths";
import { useMemo, useState } from "react";
import { shuffle, type Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { getState, isDue, recordAnswer } from "../lib/store";
import { BankGate, EmptyState, LangToggle, PageHeader, Track } from "./ui";

const NEW_PER_SESSION = 10;

function Deck({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const [round, setRound] = useState(0);
  const deck = useMemo(() => {
    const s = getState();
    const now = Date.now();
    const due = bank.questions.filter((q) => isDue(s.cards[q.id], now)).sort((a, b) => s.cards[a.id].due - s.cards[b.id].due);
    const fresh = shuffle(bank.questions.filter((q) => !s.cards[q.id])).slice(0, NEW_PER_SESSION);
    return [...due, ...fresh];
  }, [bank, round]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const answer = (known: boolean) => {
    recordAnswer(deck[idx].id, known);
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  const header = <PageHeader title={t("flashTitle")} sub={t("flashSub")} right={<LangToggle />} />;

  if (idx >= deck.length)
    return (
      <div>
        {header}
        <EmptyState
          img={u("/illustrations/empty-clear-road.svg")}
          title={t("flashDone")}
          sub={t("flashDoneSub")}
          action={
            <button
              className="btn btn-secondary b3d"
              onClick={() => {
                setIdx(0);
                setRound((r) => r + 1);
              }}
            >
              {t("again")}
            </button>
          }
        />
      </div>
    );

  const q = deck[idx];
  return (
    <div className="max-w-xl mx-auto">
      {header}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <Track value={idx / deck.length} />
        </div>
        <span className="text-sm font-bold text-ink-2 tabular-nums">
          {deck.length - idx} {t("flashLeft")}
        </span>
      </div>

      <div key={`${q.id}-${flipped}`} className={`card p-6 min-h-80 flex flex-col ${flipped ? "flip border-primary bg-primary-soft" : "rise"}`}>
        {q.sign && <img src={u(`/signs/${q.sign}`)} alt="" className="mx-auto mb-4 h-28 w-auto" />}
        <p className="text-xl font-bold leading-[26px]">{q.stem[lang]}</p>
        {flipped && (
          <div className="mt-5 pt-5 border-t-2 border-line">
            <p className="text-xs font-bold text-primary-edge">{t("rightAnswer")}</p>
            <p className="text-lg font-bold mt-1">{q.choices[q.answer][lang]}</p>
            {q.explanation && <p className="text-sm text-ink-2 mt-3">{q.explanation[lang]}</p>}
          </div>
        )}
      </div>

      <div className="mt-5 flex gap-3">
        {!flipped ? (
          <button className="btn btn-primary b3d flex-1" onClick={() => setFlipped(true)}>
            {t("flashReveal")}
          </button>
        ) : (
          <>
            <button className="btn btn-secondary b3d flex-1" onClick={() => answer(false)}>
              {t("flashNotYet")}
            </button>
            <button className="btn btn-good b3d flex-1" onClick={() => answer(true)}>
              {t("flashKnow")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Flashcards() {
  return <BankGate>{(bank) => <Deck bank={bank} />}</BankGate>;
}
