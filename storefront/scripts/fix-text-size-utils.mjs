import fs from "node:fs";
import path from "node:path";

const root = path.resolve("src");
const re = /text-\[var\(--text-(headline|body|label|price)[^)]*\)\]/g;

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) files.push(full);
  }
  return files;
}

let changed = 0;
for (const file of walk(root)) {
  const before = fs.readFileSync(file, "utf8");
  const after = before.replace(re, (match) => match.replace("text-[var(", "text-[length:var("));
  if (after !== before) {
    fs.writeFileSync(file, after);
    changed += 1;
    console.log(path.relative(process.cwd(), file));
  }
}
console.log(`Updated ${changed} files`);
