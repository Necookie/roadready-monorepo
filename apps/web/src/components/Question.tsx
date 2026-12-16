import { u } from "../lib/paths";
import type { Lang, Question } from "../lib/bank";
import { useT } from "../lib/i18n";
import { SaveButton } from "./SaveButton";

type Props = {
  q: Question;
  lang: Lang;
  order: number[];
  picked: number | null;
  revealed: boolean;
  onPick: (i: number) => void;
};

export function optionState(i: number, q: Question, picked: number | null, revealed: boolean) {
  if (revealed) {
    if (i === q.answer) return "correct";
    if (i === picked) return "wrong";
    return "muted";
  }
  return i === picked ? "selected" : "default";
}

export function QuestionView({ q, lang, order, picked, revealed, onPick }: Props) {
  const { t } = useT();
  return (
    <div key={q.id} className="rise">
      {q.status === "sample" && <span className="badge bg-line text-ink-2 mb-3">{t("sample")}</span>}
      <div className="flex items-start gap-2">
        <h2 className="flex-1 text-xl leading-[26px] font-bold">{q.stem[lang]}</h2>
        <SaveButton id={q.id} className="-mt-1.5 -mr-2" />
      </div>
      {q.sign && (
        <div className="card mt-4 p-5 grid place-items-center">
          <img src={u(`/signs/${q.sign}`)} alt="" className="h-36 w-auto max-w-full" />
        </div>
      )}
      <div className="mt-5 flex flex-col gap-2.5" role="radiogroup">
        {order.map((i, pos) => {
          const state = optionState(i, q, picked, revealed);
          const fx = revealed ? (state === "wrong" ? "shake" : state === "correct" && picked !== null ? "glow" : "") : "";
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={picked === i}
              disabled={revealed}
              data-state={state}
              className={`option b3d ${fx}`}
              onClick={() => onPick(i)}
            >
              <span className="kbd" aria-hidden="true">
                {"ABCD"[pos]}
              </span>
              <span className="flex-1">{q.choices[i][lang]}</span>
              {state === "correct" && <Mark ok />}
              {state === "wrong" && <Mark ok={false} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Mark({ ok, size = 22 }: { ok: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label={ok ? "tama" : "mali"} className="flex-none">
      <circle cx="12" cy="12" r="11" fill={ok ? "#2F8A57" : "#C8202F"} />
      {ok ? (
        <path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8 8l8 8M16 8l-8 8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </svg>
  );
}
