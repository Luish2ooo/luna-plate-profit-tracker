// The phone signs in with the app's own sessions (src/lib/access.ts), not Supabase Auth.
// api-auth.server.ts loads this module as the project's verifier.
import { readSession } from "./access";

export async function authenticateApiRequest(request: Request, allowAnonymous = false) {
  const session = await readSession(request);
  if (!session && !allowAnonymous) return null;
  // No data token: the tables are closed to the public keys, so routes use the service-role client.
  return { userId: session?.person.id ?? null, getDataAccessToken: async () => null };
}
