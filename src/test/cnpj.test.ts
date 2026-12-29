import { describe, expect, it } from "vitest";

import { formatCnpj, isValidCnpj } from "@/lib/cnpj";

describe("CNPJ on the receipt", () => {
  it("accepts the restaurant's CNPJ, with or without punctuation", () => {
    expect(isValidCnpj("67.843.459/0001-28")).toBe(true);
    expect(isValidCnpj("67843459000128")).toBe(true);
  });
  it("refuses a CNPJ with a wrong digit or the wrong length", () => {
    expect(isValidCnpj("67.843.459/0001-29")).toBe(false);
    expect(isValidCnpj("67.843.459/0001")).toBe(false);
    expect(isValidCnpj("00.000.000/0000-00")).toBe(false);
  });
  it("accepts the format with letters", () => {
    expect(isValidCnpj("12.ABC.345/01DE-35")).toBe(true);
  });
  it("prints it as 67.843.459/0001-28", () => {
    expect(formatCnpj("67843459000128")).toBe("67.843.459/0001-28");
  });
});
