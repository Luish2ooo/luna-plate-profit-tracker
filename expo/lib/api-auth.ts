// The app has no sign-in, so the generated client sends no token.
export async function getAccessToken(): Promise<string | null> {
  return null;
}
