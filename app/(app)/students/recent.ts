/** The students a mentor opened last, kept on this device only. Codes, no names. Each mentor has their own list. */
const key = (me: string) => `acedra-recent-${me}`;
const kept = 2;

export function readRecent(me: string) {
  try {
    return localStorage.getItem(key(me)) ?? "";
  } catch {
    return ""; // Some browsers block storage. The list then stays hidden.
  }
}

export function addRecent(me: string, code: string) {
  const codes = [code, ...readRecent(me).split(",").filter((item) => item && item !== code)];
  try {
    localStorage.setItem(key(me), codes.slice(0, kept).join(","));
  } catch {}
}

export function watchRecent(changed: () => void) {
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}
