"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useState } from "react";

export type Usage = {
  fiveHourPct: number | null;
  fiveHourResetsAt: string | null;
  sevenDayPct: number | null;
  sevenDayResetsAt: string | null;
  reportedAt: string;
} | null;

function timeUntil(iso: string | null): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "reset";
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (h >= 24) return `resets in ${Math.floor(h / 24)}d ${h % 24}h`;
  return h > 0 ? `resets in ${h}h ${m}m` : `resets in ${m}m`;
}

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Colour slides from lime to amber to red as the window fills up. */
function tone(used: number) {
  if (used >= 85) return ["#ff5d73", "#ff9a5d"];
  if (used >= 60) return ["#ff8a3d", "#ffd27a"];
  return ["#9cf05a", "#38c8ff"];
}

function Gauge({ label, used, resetsAt, delay }: { label: string; used: number | null; resetsAt: string | null; delay: number }) {
  const size = 92;
  const stroke = 7;
  const r = (size - stroke) / 2 - 4;
  const c = 2 * Math.PI * r;
  const arc = 0.75; // 270° gauge
  const left = used === null ? null : Math.max(0, 100 - used);

  const mv = useMotionValue(0);
  const shown = useTransform(mv, (v) => Math.round(v));
  const [text, setText] = useState("–");
  useEffect(() => shown.on("change", (v) => setText(String(v))), [shown]);
  useEffect(() => {
    if (left === null) return;
    const ctl = animate(mv, left, { duration: 1.4, delay, ease: [0.16, 1, 0.3, 1] });
    return () => ctl.stop();
  }, [left, mv, delay]);

  const [a, b] = tone(used ?? 0);
  const id = `g-${label.replace(/\W/g, "")}`;
  const ticks = Array.from({ length: 28 });

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[135deg]">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={a} />
              <stop offset="100%" stopColor={b} />
            </linearGradient>
          </defs>
          {ticks.map((_, i) => {
            const angle = (i / (ticks.length - 1)) * arc * 2 * Math.PI;
            const r1 = size / 2 - 1;
            const r2 = size / 2 - 3.5;
            return (
              <line
                key={i}
                x1={size / 2 + r1 * Math.cos(angle)}
                y1={size / 2 + r1 * Math.sin(angle)}
                x2={size / 2 + r2 * Math.cos(angle)}
                y2={size / 2 + r2 * Math.sin(angle)}
                stroke="var(--line-strong)"
                strokeWidth={1}
              />
            );
          })}
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * arc} ${c}`} />
          {left !== null && (
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={`url(#${id})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${c * arc} ${c}`}
              initial={{ strokeDashoffset: c * arc }}
              animate={{ strokeDashoffset: c * arc * (1 - left / 100) }}
              transition={{ duration: 1.4, delay, ease: [0.16, 1, 0.3, 1] }}
              style={{ filter: `drop-shadow(0 0 6px ${a}88)` }}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-xl font-semibold tabular-nums leading-none">
            {text}
            {left !== null && <span className="text-xs text-muted">%</span>}
          </span>
          <span className="mt-1 text-[10px] text-muted">left</span>
        </div>
      </div>
      <span className="mt-1 text-xs font-medium">{label}</span>
      <span className="text-[10px] text-faint">{timeUntil(resetsAt) || " "}</span>
    </div>
  );
}

export function UsageGauges({ initial }: { initial: Usage }) {
  const [usage, setUsage] = useState<Usage>(initial);
  const [, tick] = useState(0);

  useEffect(() => {
    const load = () =>
      fetch("/api/usage")
        .then((r) => (r.ok ? r.json() : null))
        .then((u) => u !== null && setUsage(u))
        .catch(() => {});
    const id = setInterval(() => {
      load();
      tick((n) => n + 1);
    }, 30_000);
    return () => clearInterval(id);
  }, []);

  if (!usage) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-4 text-xs text-muted">
        <p className="font-medium text-text">Usage not reported yet</p>
        <p className="mt-1">Set up usage reporting under Connect Claude (key icon below), then use Claude Code once. Your 5-hour and weekly limits will appear here.</p>
      </div>
    );
  }

  const stale = Date.now() - new Date(usage.reportedAt).getTime() > 6 * 3600_000;
  return (
    <div className="rounded-2xl border border-line bg-panel p-3 backdrop-blur-xl">
      <div className="flex justify-around">
        <Gauge label="5-hour" used={usage.fiveHourPct} resetsAt={usage.fiveHourResetsAt} delay={0.1} />
        <Gauge label="Weekly" used={usage.sevenDayPct} resetsAt={usage.sevenDayResetsAt} delay={0.25} />
      </div>
      <p className={`mt-2 text-center text-[10px] ${stale ? "text-s-building" : "text-faint"}`}>
        Reported {ago(usage.reportedAt)} from Claude Code
      </p>
    </div>
  );
}
