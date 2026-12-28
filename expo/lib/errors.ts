import { ApiError, BackendUnavailableError } from "./lovable-api";

/** What the server answered in `error`, when it answered one. */
export function apiErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) return "";
  const body = error.body;
  const text = body && typeof body === "object" ? (body as { error?: unknown }).error : undefined;
  return typeof text === "string" ? text : "";
}

/** A short sentence the person can act on; never a raw technical message. */
export function errorMessage(error: unknown): string {
  if (error instanceof BackendUnavailableError) return "Os dados não estão disponíveis aqui agora.";
  const text = apiErrorText(error);
  if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status) && text && !text.startsWith("Invalid")) {
    return text;
  }
  return "Não deu certo. Confira a internet e tente de novo.";
}
