// All money is kept in cents, as whole numbers.

export function formatBRL(cents: number): string {
  const abs = Math.abs(Math.round(cents));
  const reais = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = String(abs % 100).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}R$ ${reais},${rest}`;
}

/** Reads what a person types ("25", "25,5", "1.234,56"); null when it is not a value. */
export function parseBRL(text: string): number | null {
  let clean = text.replace(/R\$|\s/g, "");
  if (clean.includes(",")) clean = clean.replace(/\./g, "").replace(",", ".");
  else if (!/^\d+\.\d{1,2}$/.test(clean)) clean = clean.replace(/\.(?=\d{3}(\D|$))/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

/** The register keypad fills from the cents up, like a card machine. */
export function pressKey(cents: number, key: string): number {
  if (key === "back") return Math.floor(cents / 10);
  const next = Number(`${cents}${key}`);
  return next > 99_999_999 ? cents : next;
}

/** Change to give back; negative means money is still missing. */
export function changeFor(totalCents: number, receivedCents: number): number {
  return receivedCents - totalCents;
}

const DENOMINATIONS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1];

/** The fewest notes and coins that make up the change. */
export function breakdown(cents: number): { value: number; count: number }[] {
  let left = Math.max(0, cents);
  const parts: { value: number; count: number }[] = [];
  for (const value of DENOMINATIONS) {
    const count = Math.floor(left / value);
    if (count > 0) parts.push({ value, count });
    left -= count * value;
  }
  return parts;
}

export function profitOf(revenueCents: number, costCents: number): number {
  return revenueCents - costCents;
}

export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, "0")}`;
}

export type DayTotals = { day: string; salesCount: number; revenueCents: number; costCents: number };

/** Totals for the last `periodDays` days (today included) and for the same span right before. */
export function summarize(days: DayTotals[], periodDays: number, today: Date) {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const span = (offset: number, length: number) =>
    Array.from({ length }, (_, i) => {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset - (length - 1 - i));
      const found = byDay.get(dayKey(date));
      return {
        date,
        salesCount: found?.salesCount ?? 0,
        revenueCents: found?.revenueCents ?? 0,
        costCents: found?.costCents ?? 0,
        profitCents: profitOf(found?.revenueCents ?? 0, found?.costCents ?? 0),
      };
    });
  const total = (list: ReturnType<typeof span>) =>
    list.reduce(
      (sum, d) => ({
        salesCount: sum.salesCount + d.salesCount,
        revenueCents: sum.revenueCents + d.revenueCents,
        costCents: sum.costCents + d.costCents,
        profitCents: sum.profitCents + d.profitCents,
      }),
      { salesCount: 0, revenueCents: 0, costCents: 0, profitCents: 0 },
    );
  return {
    current: total(span(0, periodDays)),
    previous: total(span(periodDays, periodDays)),
    // A single day says nothing about progress, so "today" still draws the week.
    series: span(0, Math.max(7, periodDays)),
  };
}
