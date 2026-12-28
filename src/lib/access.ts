// Sign-in the app checks itself: the owner's password and each staff member's PIN.
// Every table is closed to the public keys, so routes read and write with the service-role
// client only after `requireMember` or `requireOwner` has read the person from the session.

import { apiError } from "./api-route";

export type Person = { id: string; name: string; role: "owner" | "staff"; mustChange: boolean };
export type Session = { sessionId: string; deviceId: string; person: Person };

export const OWNER_PASSWORD_MIN = 12;
export const PIN_PATTERN = /^\d{4}$/;
const OWNER_SESSION_DAYS = 60;
const STAFF_SESSION_HOURS = 18;

export async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(text: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))));
}

export function newToken(): string {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

export function newPin(): string {
  const box = new Uint32Array(1);
  // Reject the tail of the range, so every PIN is equally likely.
  do crypto.getRandomValues(box);
  while ((box[0] ?? 0) >= 4_294_960_000);
  return String((box[0] ?? 0) % 10_000).padStart(4, "0");
}

async function scryptKey(secret: string, salt: Uint8Array): Promise<Uint8Array> {
  const { scrypt } = await import("node:crypto");
  return new Promise((resolve, reject) => {
    scrypt(secret, salt, 32, (error, key) => (error ? reject(error) : resolve(new Uint8Array(key))));
  });
}

export async function hashSecret(secret: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `scrypt$${hex(salt)}$${hex(await scryptKey(secret, salt))}`;
}

function sameText(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return diff === 0;
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const [kind, saltHex, keyHex] = stored.split("$");
  if (kind !== "scrypt" || !saltHex || !keyHex) return false;
  const salt = Uint8Array.from(saltHex.match(/../g) ?? [], (pair) => parseInt(pair, 16));
  return sameText(hex(await scryptKey(secret, salt)), keyHex);
}

/** Compares without storing: both sides are hashed first, so length and content do not leak through timing. */
export async function sameSecret(a: string, b: string): Promise<boolean> {
  return sameText(await sha256(a), await sha256(b));
}

// A visitor can fake x-forwarded-for; this header is set by the host.
export function callerAddress(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? "none";
}

type Limit = { key: string; limit: number; window: string };

export function passwordLimits(id: string, request: Request): Limit[] {
  return [
    { key: `person:${id}:${callerAddress(request)}`, limit: 5, window: "15 minutes" },
    { key: `person:${id}`, limit: 50, window: "1 hour" },
  ];
}

export function pinLimits(id: string): Limit[] {
  return [
    { key: `pin:${id}`, limit: 5, window: "15 minutes" },
    { key: `pin-day:${id}`, limit: 30, window: "1 day" },
  ];
}

/** Takes one attempt per key before the secret is looked at, and refuses when none is left. */
export async function takeAttempts(limits: Limit[]): Promise<void> {
  const admin = await db();
  for (const { key, limit, window } of limits) {
    const { data, error } = await admin.rpc("take_sign_in_attempt", { _key: key, _limit: limit, _window: window });
    if (error || data !== true) throw apiError(403, "Muitas tentativas. Espere um pouco e tente de novo.");
  }
}

/** After a correct secret, so only wrong ones use up a limit. */
export async function clearAttempts(limits: Limit[]): Promise<void> {
  const admin = await db();
  const { error } = await admin
    .from("sign_in_attempts")
    .delete()
    .in(
      "key",
      limits.map((l) => l.key),
    );
  if (error) throw error;
}

export async function findDevice(deviceToken: string | undefined): Promise<string | null> {
  if (!deviceToken) return null;
  const admin = await db();
  const { data, error } = await admin
    .from("devices")
    .select("id")
    .eq("token_hash", await sha256(deviceToken))
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

export async function createDevice(): Promise<{ deviceId: string; deviceToken: string }> {
  const deviceToken = newToken();
  const admin = await db();
  const { data, error } = await admin
    .from("devices")
    .insert({ token_hash: await sha256(deviceToken) })
    .select("id")
    .single();
  if (error) throw error;
  return { deviceId: data.id, deviceToken };
}

export async function createSession(
  person: { id: string; role: string; session_version: number },
  deviceId: string,
): Promise<string> {
  const sessionToken = newToken();
  const hours = person.role === "owner" ? OWNER_SESSION_DAYS * 24 : STAFF_SESSION_HOURS;
  const admin = await db();
  const { error } = await admin.from("sessions").insert({
    token_hash: await sha256(sessionToken),
    person_id: person.id,
    device_id: deviceId,
    session_version: person.session_version,
    expires_at: new Date(Date.now() + hours * 3_600_000).toISOString(),
  });
  if (error) throw error;
  return sessionToken;
}

export function toPerson(row: { id: string; name: string; role: string; must_change: boolean }): Person {
  return { id: row.id, name: row.name, role: row.role === "owner" ? "owner" : "staff", mustChange: row.must_change };
}

const sessions = new WeakMap<Request, Session>();

/** Reads the person from the bearer token; the person and role always come from the database. */
export async function readSession(request: Request): Promise<Session | null> {
  const known = sessions.get(request);
  if (known) return known;
  const header = request.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const admin = await db();
  const { data, error } = await admin
    .from("sessions")
    .select("id, device_id, session_version, expires_at, people(id, name, role, must_change, session_version)")
    .eq("token_hash", await sha256(token))
    .maybeSingle();
  if (error) throw error;
  const person = data?.people;
  if (!data || !person) return null;
  // A changed or reset secret raises the person's version and ends every older session.
  if (new Date(data.expires_at).getTime() < Date.now() || data.session_version !== person.session_version) return null;
  const session = { sessionId: data.id, deviceId: data.device_id, person: toPerson(person) };
  sessions.set(request, session);
  return session;
}

/** Anyone signed in, also someone who still has to choose their own PIN. */
export async function requireSession(request: Request): Promise<Session> {
  const session = await readSession(request);
  if (!session) throw apiError(401, "Sign-in required");
  return session;
}

export async function requireMember(request: Request): Promise<Session> {
  const session = await requireSession(request);
  if (session.person.mustChange) throw apiError(403, "Escolha seu código antes de continuar");
  return session;
}

export async function requireOwner(request: Request, message = "Só o dono pode fazer isso"): Promise<Session> {
  const session = await requireMember(request);
  if (session.person.role !== "owner") throw apiError(403, message);
  return session;
}
