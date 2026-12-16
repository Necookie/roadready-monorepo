import { useMemo, useState } from "react";
import type { Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { u } from "../lib/paths";
import { Mark } from "./Question";
import { SaveButton } from "./SaveButton";
import { useStore } from "../lib/store";
import { BankGate, LangToggle, PageHeader } from "./ui";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function StudyView({ bank }: { bank: Bank }) {
  const { lang, t } = useT();
  const { saved } = useStore();
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState("");
  const [answers, setAnswers] = useState(true);

  const list = useMemo(() => {
    const q = norm(query.trim());
    return bank.questions.filter((x) => {
      if (cat === "saved" ? !saved.includes(x.id) : cat !== "all" && x.category !== cat) return false;
      if (!q) return true;
      const text = [x.stem.tl, x.stem.en, ...x.choices.flatMap((c) => [c.tl, c.en])].join(" ");
      return norm(text).includes(q);
    });
  }, [bank, cat, query, saved]);

  const chips = [
    { id: "all", label: t("all") },
    { id: "saved", label: `${t("saved")} (${saved.length})` },
    ...bank.categories.map((c) => ({ id: c.id, label: c[lang] })),
  ];

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("studyTitle")} sub={t("studySub")} right={<LangToggle />} />

      <div className="sticky top-0 z-20 -mx-5 px-5 lg:-mx-10 lg:px-10 py-3 bg-page/95 backdrop-blur">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className="w-full h-12 rounded-[14px] border-2 border-line-2 bg-white px-4 text-base outline-none focus:border-primary"
        />
        <div className="flex gap-2 mt-3 overflow-x-auto sm:flex-wrap pb-1">
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              aria-pressed={cat === c.id}
              className={`chip flex-none border-2 ${cat === c.id ? "border-primary bg-primary-soft text-primary-edge" : "border-line text-ink-2"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between mt-2 mb-3">
        <p className="text-xs font-bold text-ink-2">
          {list.length} {t("questionsCount")}
        </p>
        <button type="button" onClick={() => setAnswers((a) => !a)} className="link text-sm">
          {answers ? t("hideAnswers") : t("showAnswers")}
        </button>
      </div>

      {list.length === 0 && <p className="card p-6 text-center text-ink-2">{cat === "saved" && !query ? t("savedEmpty") : t("noResults")}</p>}

      <ol className="flex flex-col gap-3">
        {list.map((q, i) => (
          <li key={q.id} className="card p-4">
            <div className="flex gap-3">
              <span className="text-sm font-bold text-ink-3 tabular-nums w-7 flex-none">{i + 1}.</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <p className="flex-1 font-bold leading-snug">{q.stem[lang]}</p>
                  <SaveButton id={q.id} className="-mt-2 -mr-2" />
                </div>
                {q.sign && <img src={u(`/signs/${q.sign}`)} alt="" loading="lazy" className="h-24 w-auto mt-3" />}
                <ul className="mt-3 flex flex-col gap-1.5">
                  {q.choices.map((c, k) => {
                    const right = answers && k === q.answer;
                    return (
                      <li
                        key={k}
                        className={`flex items-start gap-2 rounded-[10px] px-2.5 py-1.5 text-sm ${right ? "bg-good-soft text-good-ink font-bold" : "text-ink-2"}`}
                      >
                        <span className="font-bold w-4 flex-none">{"ABCD"[k]}.</span>
                        <span className="flex-1">{c[lang]}</span>
                        {right && <Mark ok size={18} />}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Study() {
  return <BankGate>{(bank) => <StudyView bank={bank} />}</BankGate>;
}
