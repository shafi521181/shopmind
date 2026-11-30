import fs from "node:fs";

const c = fs.readFileSync(".next/static/css/b1e2e8a990fecee5.css", "utf8");

function show(needle) {
  const i = c.indexOf(needle);
  console.log("\n===", needle, "idx", i);
  if (i >= 0) console.log(c.slice(Math.max(0, i - 60), i + 140));
}

show("--text-label-lg");
show("#ffffff");
show("bg-ai-violet");

for (const re of [
  /\.text-\\\[var\\(--text-label-lg\\)\\\]\{[^}]+\}/g,
  /\.text-\\\[\\\#ffffff\\\]\{[^}]+\}/g,
  /\.text-\\\[\#ffffff\\\]\{[^}]+\}/g,
  /\.bg-ai-violet\{[^}]+\}/g,
]) {
  const hits = [...c.matchAll(re)].map((m) => m[0]);
  console.log("\nre", re, hits.slice(0, 5));
}
