import { u } from "../lib/paths";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useBank, type Bank } from "../lib/bank";
import { useT } from "../lib/i18n";
import { askPersist, streak, useStore } from "../lib/store";

export function LangToggle() {
  const { lang, setLang } = useT();
  return (
    <div className="chip b3d !mb-1 p-0.5 gap-0" role="group" aria-label="Wika / Language">
      {(["tl", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`h-7 px-2.5 rounded-full text-xs font-bold uppercase transition-colors ${
            lang === l ? "bg-primary text-white" : "text-ink-2"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Flame({ size = 20 }: { size?: number }) {
  return (
    <svg className="flame" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.5 1.4-4 2.5-5 .2 1.6.9 2.7 2 3.2C11 8.5 11.4 5 12 2Z" fill="#F28C28" stroke="#1E2430" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 12.5c.8 1.2 2 2 2 3.6a2 2 0 0 1-4 0c0-1.2.9-2.2 2-3.6Z" fill="#F6C445" />
    </svg>
  );
}

export function StreakChip() {
  const s = useStore();
  const { t } = useT();
  const n = streak(s.days);
  return (
    <span className="chip border-2 border-line" title={`${n} ${t("streakDays")}`}>
      <Flame />
      {n}
    </span>
  );
}

export function Track({ value, state, animate }: { value: number; state?: "done" | "weak"; animate?: boolean }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className={`track ${animate ? "fill" : ""}`} data-state={state} role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct * 100}%` }} />
    </div>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-[28px] leading-[34px] font-extrabold">{title}</h1>
        {sub && <p className="text-sm text-ink-2 mt-1 max-w-xl">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

/** The pre-rendered 3D jeepney loop. Plays only while visible; shows the poster under reduce motion. */
export function LoopVideo({ className = "", height }: { className?: string; height: number }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  const style = { height, width: "100%", objectFit: "cover" as const };
  return (
    <div className={className}>
      <video ref={ref} className="loopv" style={style} autoPlay muted loop playsInline preload="auto" poster={u("/media/jeep-loop-poster.jpg")} aria-hidden="true">
        <source src={u("/media/jeep-loop.webm")} type="video/webm" />
        <source src={u("/media/jeep-loop.mp4")} type="video/mp4" />
      </video>
      <img className="loopp" style={style} src={u("/media/jeep-loop-poster.jpg")} alt="" />
    </div>
  );
}

export function LoadingScreen() {
  const { t } = useT();
  return (
    <div className="fixed inset-0 z-50 bg-page flex items-center justify-center p-5">
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        <p className="text-xl font-extrabold tracking-tight mb-6">
          Road<span className="text-primary">Ready</span>
        </p>
        <LoopVideo height={190} className="w-full overflow-hidden rounded-[20px] border-2 border-line bg-white" />
        <h1 className="text-xl font-bold mt-6">{t("loading")}</h1>
        <p className="text-sm text-ink-2 mt-1">{t("loadingSub")}</p>
        <div className="track w-48 mt-5">
          <span className="w-2/5" style={{ animation: "loadbar 1.2s ease-in-out infinite" }} />
        </div>
        <div className="card mt-8 p-4 flex gap-3 text-left items-center">
          <img src={u("/signs/give-way.svg")} alt="" width={44} height={44} />
          <div>
            <p className="text-xs font-bold text-primary-edge">{t("tip")}</p>
            <p className="text-sm text-ink-2">{t("tipText")}</p>
          </div>
        </div>
        <p className="text-xs text-ink-3 mt-8">Hindi opisyal na app ng LTO o DOTr.</p>
      </div>
    </div>
  );
}

const SPLASH_KEY = "rr:splash";

/** Loads the question bank. Shows the loading screen on the first open of a session. */
export function BankGate({ children }: { children: (bank: Bank) => ReactNode }) {
  const { bank, error, retry } = useBank();
  const { t } = useT();
  const [splash, setSplash] = useState(() => {
    try {
      return !sessionStorage.getItem(SPLASH_KEY);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    askPersist();
    if (!splash) return;
    const id = setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_KEY, "1");
      } catch {}
      setSplash(false);
    }, 1400);
    return () => clearTimeout(id);
  }, [splash]);

  if (error)
    return (
      <div className="card p-6 text-center max-w-md mx-auto">
        <p className="text-ink-2">{t("loadError")}</p>
        <button className="btn btn-primary b3d mt-4" onClick={retry}>
          {t("retry")}
        </button>
      </div>
    );
  if (!bank || splash) return <LoadingScreen />;
  return <>{children(bank)}</>;
}

export function EmptyState({ img, title, sub, action }: { img: string; title: string; sub: string; action?: ReactNode }) {
  return (
    <div className="card p-8 flex flex-col items-center text-center rise">
      <img src={img} alt="" width={240} height={160} className="mb-4" />
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-sm text-ink-2 mt-2 max-w-sm">{sub}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
