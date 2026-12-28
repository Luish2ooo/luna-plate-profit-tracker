import { describe, expect, it } from "vitest";

import { hashSecret, newPin, OWNER_PASSWORD_MIN, PIN_PATTERN, verifySecret } from "@/lib/access";

describe("sign-in secrets", () => {
  it("accepts only the secret that was stored", async () => {
    const stored = await hashSecret("4826");
    expect(stored).not.toContain("4826");
    expect(await verifySecret("4826", stored)).toBe(true);
    expect(await verifySecret("4827", stored)).toBe(false);
  });

  it("hands out staff codes of 4 numbers", () => {
    for (let i = 0; i < 50; i++) expect(newPin()).toMatch(PIN_PATTERN);
    expect(PIN_PATTERN.test("12345")).toBe(false);
    expect(PIN_PATTERN.test("12a4")).toBe(false);
  });

  it("asks the owner for a password of 12 characters or more", () => {
    expect(OWNER_PASSWORD_MIN).toBe(12);
  });
});
