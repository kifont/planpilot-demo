import type { ReactNode } from "react";

export type BadgeTone = "good" | "warning" | "bad" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  good: "bg-accent-soft text-accent",
  warning: "bg-amber-100 text-amber-900",
  bad: "bg-red-100 text-red-800",
  neutral: "bg-stone-100 text-stone-700",
};

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
