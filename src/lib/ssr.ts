import { createIsomorphicFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

export const isServer = typeof window === "undefined";

/**
 * Sets the HTTP status of the page being rendered. Does nothing in the browser.
 * The framework ignores setResponseStatus() for pages but keeps headers, so
 * src/server.ts turns this header into the real status.
 */
export const setStatus = createIsomorphicFn()
  .server((code: number) => setResponseHeader("x-page-status", String(code)))
  .client((_code: number) => {});

const TIMEOUT_MS = 5000;

/**
 * Runs a loader's fetches without letting them break the page. If the database is
 * slow or down, the page still renders and the browser fetches the data itself;
 * the 503 tells search engines to come back later instead of indexing it empty.
 */
export async function loadSafely<T>(load: () => Promise<T>): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      load(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Loader timed out")), TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    console.error(error);
    setStatus(503);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** Loads list data into the server-rendered page. In the browser, pages show their own skeletons. */
export async function loadOnServer(load: () => Promise<unknown>): Promise<void> {
  if (isServer) await loadSafely(load);
}
