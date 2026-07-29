import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const textExtensions = new Set([".css", ".html", ".js", ".json", ".md", ".mjs"]);
const ignoredDirectories = new Set([".git", "node_modules", "outputs", "work"]);
const decoder = new TextDecoder("utf-8", { fatal: true });
const failures = [];
let checked = 0;

async function walk(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      await walk(file);
      continue;
    }
    if (!textExtensions.has(path.extname(entry.name).toLowerCase())) continue;

    checked += 1;
    try {
      const text = decoder.decode(await readFile(file));
      if (text.includes("\uFFFD")) failures.push(`${path.relative(root, file)} contains U+FFFD`);
      if (text.slice(1).includes("\uFEFF")) failures.push(`${path.relative(root, file)} contains an embedded BOM`);
    } catch {
      failures.push(`${path.relative(root, file)} is not valid UTF-8`);
    }
  }
}

await walk(root);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Source encoding check passed (${checked} UTF-8 files)`);
}
