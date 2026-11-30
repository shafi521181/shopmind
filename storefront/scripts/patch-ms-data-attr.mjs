import fs from "fs";
import path from "path";

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith(".tsx") || ent.name.endsWith(".ts")) out.push(p);
  }
  return out;
}

let changed = 0;
for (const f of walk("src")) {
  let c = fs.readFileSync(f, "utf8");
  const orig = c;

  // Multiline material-symbols span with {name} text child → data-ms self-closing
  c = c.replace(/<span([^>]*)>\s*\{name\}\s*<\/span>/g, (match, attrs) => {
    if (!/material-symbols/.test(attrs)) return match;
    let a = attrs;
    if (!/aria-hidden/.test(a)) a += " aria-hidden";
    if (!/data-ms=/.test(a)) a += " data-ms={name}";
    return `<span${a} />`;
  });

  if (c !== orig) {
    fs.writeFileSync(f, c);
    changed += 1;
    console.log("updated", f);
  }
}
console.log("files changed", changed);
