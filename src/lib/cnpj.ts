// CNPJ rules: 12 letters or digits plus 2 check digits (the format with letters is valid since July 2026).

export const normalizeCnpj = (text: string) => text.toUpperCase().replace(/[^0-9A-Z]/g, "");

function checkDigit(chars: string): number {
  let sum = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const weight = 2 + ((chars.length - 1 - i) % 8);
    sum += (chars.charCodeAt(i) - 48) * weight;
  }
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidCnpj(text: string): boolean {
  const cnpj = normalizeCnpj(text);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(.)\1{13}$/.test(cnpj)) return false;
  const first = checkDigit(cnpj.slice(0, 12));
  return cnpj.endsWith(`${first}${checkDigit(cnpj.slice(0, 12) + String(first))}`);
}

/** 67843459000128 becomes 67.843.459/0001-28; anything else is returned as it came. */
export function formatCnpj(text: string): string {
  const c = normalizeCnpj(text);
  if (c.length !== 14) return text;
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}
