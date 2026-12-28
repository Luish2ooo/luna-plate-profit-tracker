import { describe, expect, test } from "bun:test";

import { breakdown, changeFor, formatBRL, parseBRL, pressKey, summarize } from "./money";

describe("caixa", () => {
  test("troco é o valor recebido menos o valor do prato", () => {
    expect(changeFor(2800, 5000)).toBe(2200);
    expect(changeFor(2800, 2000)).toBe(-800);
  });
  test("troco em notas e moedas soma o valor certo", () => {
    expect(breakdown(2275)).toEqual([
      { value: 2000, count: 1 },
      { value: 200, count: 1 },
      { value: 50, count: 1 },
      { value: 25, count: 1 },
    ]);
  });
  test("teclado e valores digitados", () => {
    expect(pressKey(50, "00")).toBe(5000);
    expect(pressKey(5000, "back")).toBe(500);
    expect(parseBRL("25,50")).toBe(2550);
    expect(parseBRL("1.234,5")).toBe(123450);
    expect(parseBRL("abc")).toBeNull();
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
  });
});

describe("lucro", () => {
  test("lucro é o preço cobrado menos o custo dos pratos", () => {
    const report = summarize(
      [
        { day: "2026-12-27", salesCount: 1, revenueCents: 3000, costCents: 1000 },
        { day: "2026-12-28", salesCount: 2, revenueCents: 5000, costCents: 2200 },
      ],
      1,
      new Date(2026, 11, 28),
    );
    expect(report.current.profitCents).toBe(2800);
    expect(report.previous.profitCents).toBe(2000);
  });
});
