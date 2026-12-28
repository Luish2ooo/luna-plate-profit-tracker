import { ApiError, BackendUnavailableError } from "./lovable-api";

/** A short sentence the person can act on; never a raw technical message. */
export function errorMessage(error: unknown): string {
  if (error instanceof BackendUnavailableError) return "Os dados não estão disponíveis aqui agora.";
  if (error instanceof ApiError && [400, 403, 404, 409].includes(error.status) && !error.message.startsWith("Invalid")) {
    return error.message;
  }
  const text = error instanceof Error ? error.message : "";
  if (/invalid login credentials/i.test(text)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(text)) return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
  if (/already registered/i.test(text)) return "Este e-mail já tem conta. Toque em Entrar.";
  if (/password should|weak password/i.test(text)) return "Use uma senha mais forte, com pelo menos 6 caracteres.";
  if (/rate limit/i.test(text)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Não deu certo. Confira a internet e tente de novo.";
}
