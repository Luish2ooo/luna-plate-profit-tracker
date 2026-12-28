import { ApiError, BackendUnavailableError } from "./lovable-api";

/** A short sentence the person can act on; never a raw technical message. */
export function errorMessage(error: unknown): string {
  if (error instanceof BackendUnavailableError) return "Os dados não estão disponíveis aqui agora.";
  if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status) && !error.message.startsWith("Invalid")) {
    return error.message;
  }
  return "Não deu certo. Confira a internet e tente de novo.";
}
