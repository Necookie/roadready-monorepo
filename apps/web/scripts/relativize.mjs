// Copies dist/ to dist-preview/ with relative links, for hosts that serve the
// site under a sub-path (such as a Claude artifact preview).
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";

const src = process.argv[2] ?? "dist";
const out = process.argv[3] ?? "dist-preview";
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
rmSync(join(out, "sw.js"), { force: true });

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

for (const file of walk(out)) {
  if (file.endsWith(".html")) {
    const up = relative(dirname(file), out) || ".";
    const html = readFileSync(file, "utf8").replace(
      /\b(href|src|component-url|renderer-url|before-hydration-url)="\/(?!\/)([^"]*)"/g,
      (_, attr, path) => {
        const [p, q] = path.split("?");
        const target = p === "" || p.endsWith("/") ? `${p}index.html` : p;
        return `${attr}="${up}/${target}${q ? `?${q}` : ""}"`;
      },
    );
    writeFileSync(file, html);
  } else if (file.endsWith(".css")) {
    writeFileSync(file, readFileSync(file, "utf8").replace(/url\(\/assets\//g, "url(./"));
  }
}
console.log(`preview build in ${out}/`);
