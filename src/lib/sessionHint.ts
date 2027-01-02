/**
 * Remembers that this browser was signed in, so that "/" can show new visitors
 * the landing page at once instead of a spinner while the API answers. Only a
 * hint: access is always decided by the server.
 */
const KEY = "futureca-signed-in";

export function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setSessionHint(signedIn: boolean): void {
  try {
    if (signedIn) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
