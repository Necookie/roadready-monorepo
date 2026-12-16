/**
 * Builds links that work wherever the site is served: at the domain root, or
 * under a sub-path (such as a preview host). Built chunks live in /assets/, so
 * the site root is one level up from this module.
 */
const root = import.meta.env.DEV ? new URL("/", location.href) : new URL("../", import.meta.url);
// Hosts without directory indexes (the native app, previews) need explicit index.html links.
const explicit =
  import.meta.env.PUBLIC_EXPLICIT_INDEX === "1" || location.pathname.endsWith(".html") || location.pathname.includes("/_f/");

export function u(path: string): string {
  const [p, query] = path.split("?");
  let out = new URL(p.replace(/^\//, ""), root).pathname;
  if (explicit && out.endsWith("/")) out += "index.html";
  return query ? `${out}?${query}` : out;
}
