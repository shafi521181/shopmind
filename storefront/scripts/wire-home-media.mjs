import fs from "node:fs";

const path = new URL("../src/data/fixtures/homepage.ts", import.meta.url);
let s = fs.readFileSync(path, "utf8");

if (!s.includes("homepage-media")) {
  s = s.replace(
    'import type { HomepagePayload } from "@/types/homepage";',
    'import type { HomepagePayload } from "@/types/homepage";\nimport { homeMedia } from "./homepage-media";',
  );
}

const replacements = [
  [/hero: \{[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.hero")],
  [/id: "cat-fashion"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catFashion")],
  [/id: "cat-audio"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catAudio")],
  [/id: "cat-home"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catHome")],
  [/id: "cat-fragrance"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catFragrance")],
  [/id: "cat-leather"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catLeather")],
  [/id: "cat-wellness"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.catWellness")],
  [/id: "camp-1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.deal1")],
  [/id: "camp-2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.deal2")],
  [/id: "camp-3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.deal3")],
  [/id: "camp-4"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.deal4")],
  [/id: "fp-1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.featured1")],
  [/id: "fp-2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.featured2")],
  [/id: "fp-3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.featured3")],
  [/id: "fp-4"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.featured4")],
  [/id: "tr-1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.trend1")],
  [/id: "tr-2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.trend2")],
  [/id: "tr-3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.trend3")],
  [/id: "tr-4"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.trend4")],
  [/id: "na-1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.na1")],
  [/id: "na-2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.na2")],
  [/id: "na-3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.na3")],
  [/id: "na-4"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.na4")],
  [/id: "ai-1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.ai1")],
  [/id: "ai-2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.ai2")],
  [/id: "ai-3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.ai3")],
  [/id: "ai-4"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.ai4")],
  [/id: "banner-fashion"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.bannerFashion")],
  [/id: "banner-tech"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.bannerTech")],
  [/id: "banner-home"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.bannerHome")],
  [/id: "j1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.journal1")],
  [/id: "j2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.journal2")],
  [/id: "j3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.journal3")],
  [/id: "t1"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.testimonial1")],
  [/id: "t2"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.testimonial2")],
  [/id: "t3"[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/, (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.testimonial3")],
];

// newArrivals campaign image
s = s.replace(
  /newArrivals: \{[\s\S]*?imageUrl: "\/placeholders\/[^"]+"/,
  (m) => m.replace(/imageUrl: "\/placeholders\/[^"]+"/, "imageUrl: homeMedia.newArrivalsHero"),
);

for (const [re, fn] of replacements) {
  s = s.replace(re, fn);
}

const left = (s.match(/\/placeholders\//g) || []).length;
fs.writeFileSync(path, s);
console.log("placeholders left:", left);
console.log("homeMedia refs:", (s.match(/homeMedia\./g) || []).length);
