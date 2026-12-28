// The app has no sign-in (src/lib/access.ts): nobody is identified, and every operation sets `public: true`.
// api-auth.server.ts loads this module as the project's verifier.
export async function authenticateApiRequest(_request: Request, allowAnonymous = false) {
  if (!allowAnonymous) return null;
  // No data token: the tables are closed to the public keys, so routes use the service-role client.
  return { userId: null, getDataAccessToken: async () => null };
}
