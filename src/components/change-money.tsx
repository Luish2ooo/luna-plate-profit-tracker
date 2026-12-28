import { breakdown, formatBRL } from "@/lib/money";

// The colors of real notes and coins, the same on the phone.
const MONEY_COLORS: Record<number, string> = {
  20000: "#6f747c",
  10000: "#1f7a99",
  5000: "#a85f1c",
  2000: "#c99700",
  1000: "#b0343f",
  500: "#6a4a9c",
  200: "#2b64a8",
  100: "#b8941f",
  50: "#9aa0aa",
  25: "#b8941f",
  10: "#b8941f",
  5: "#a8653a",
  1: "#9aa0aa",
};

/** The change drawn as the notes and coins to hand back. */
export function ChangeMoney({ cents }: { cents: number }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
      {breakdown(cents).map(({ value, count }) => {
        const note = value >= 200;
        const label = note ? String(value / 100) : value === 100 ? "R$1" : `${value}¢`;
        return (
          <li key={value} aria-label={`${count} de ${formatBRL(value)}`} className="flex items-center gap-1">
            <span className="text-night-foreground text-sm font-semibold">{count}×</span>
            <span
              className={
                note
                  ? "flex h-[30px] w-[52px] items-center justify-center rounded-[5px] text-sm font-bold text-white outline-1 -outline-offset-4 outline-white/50"
                  : "flex size-[34px] items-center justify-center rounded-full text-[11px] font-bold text-white outline-1 -outline-offset-4 outline-white/50"
              }
              style={{ backgroundColor: MONEY_COLORS[value] }}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
