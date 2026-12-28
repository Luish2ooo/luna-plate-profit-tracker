import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The web keeps its own copy of the phone's money rules: importing expo/lib/money.ts makes
// Vite read expo/tsconfig.json, whose `expo/tsconfig.base` only exists after installing the
// phone app, so the web build fails. This test keeps both copies the same.
describe("Money rules", () => {
  it("are the same on the web and on the phone", () => {
    const read = (file: string) => readFileSync(path.resolve(__dirname, "../..", file), "utf8");

    expect(read("src/lib/money.ts")).toBe(read("expo/lib/money.ts"));
  });
});
