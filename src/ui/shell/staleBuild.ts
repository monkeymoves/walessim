/**
 * A tab opened before a deploy asks for code files the deploy replaced, and the import fails
 * ("Failed to fetch dynamically imported module", Luke, 29 November 2026). That is not a broken
 * game: a reload fetches the new files and the saved game carries on. So the page reloads itself
 * once a session when Vite reports it (`vite:preloadError`), and an error screen that still shows
 * it offers Reload, never "Start a new game", which would throw a saved game away.
 */
const ONCE_KEY = "etifeddiaeth.reloadedForNewBuild";

/** Is this error a code file from an older build that is no longer there? */
export function isStaleBuild(message: string): boolean {
  return /dynamically imported module|Importing a module script failed|module script.*MIME|Unable to preload CSS/i.test(message);
}

/** Reload once a session when Vite cannot fetch a code file. Storage may be blocked, so every read and write is guarded. */
export function reloadOnceForNewBuild(): void {
  window.addEventListener("vite:preloadError", (event) => {
    let done = false;
    try { done = sessionStorage.getItem(ONCE_KEY) === "1"; } catch { /* blocked storage: reload anyway, once per page */ }
    if (done) return;
    try { sessionStorage.setItem(ONCE_KEY, "1"); } catch { /* as above */ }
    event.preventDefault();
    location.reload();
  });
}
