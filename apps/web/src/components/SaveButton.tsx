import { useT } from "../lib/i18n";
import { toggleSaved, useStore } from "../lib/store";

export function SaveButton({ id, className = "" }: { id: string; className?: string }) {
  const { saved } = useStore();
  const { t } = useT();
  const on = saved.includes(id);
  return (
    <button
      type="button"
      onClick={() => toggleSaved(id)}
      aria-pressed={on}
      aria-label={on ? t("saved") : t("save")}
      title={on ? t("saved") : t("save")}
      className={`w-10 h-10 flex-none grid place-items-center rounded-full hover:bg-line ${className}`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className={on ? "pop" : ""}>
        <path
          d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"
          fill={on ? "#F6C445" : "none"}
          stroke={on ? "#1E2430" : "#6B7486"}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
