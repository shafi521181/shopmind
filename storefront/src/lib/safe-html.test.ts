import { describe, expect, it } from "vitest";
import { cmsBodyToSafeHtml, htmlToPlainText, sanitizeCmsHtml } from "@/lib/safe-html";

describe("sanitizeCmsHtml", () => {
  it("strips script tags and event handlers", () => {
    const dirty =
      '<p onclick="alert(1)">Hello</p><script>alert(2)</script><a href="javascript:alert(3)">x</a>';
    const clean = sanitizeCmsHtml(dirty);
    expect(clean).not.toMatch(/script/i);
    expect(clean).not.toMatch(/onclick/i);
    expect(clean).not.toMatch(/javascript:/i);
    expect(clean).toContain("<p>");
    expect(clean).toContain("Hello");
  });

  it("keeps safe anchors and images", () => {
    const html = sanitizeCmsHtml(
      '<p>See <a href="/journal/foo" target="_blank">guide</a></p><img src="/a.jpg" alt="A" onerror="x">',
    );
    expect(html).toContain('href="/journal/foo"');
    expect(html).toContain('alt="A"');
    expect(html).not.toMatch(/onerror/i);
  });

  it("neutralises slash-separated attributes, encoded schemes and embeds", () => {
    const html = sanitizeCmsHtml(
      '<img/src="x"/onerror=alert(1)><a href="&#106;avascript:alert(1)">a</a><a href=" java\tscript:x">b</a>' +
        '<svg><script>alert(1)</script></svg><iframe src="https://evil.test"></iframe><a href="//evil.test">c</a>',
    );
    expect(html).not.toMatch(/<img[^>]*onerror=/i);
    expect(html).not.toMatch(/href="[^"]*script/i);
    expect(html).not.toMatch(/<svg|<script|<iframe|\/\/evil/i);
    expect(html).toContain(">a</a>");
  });

  it("keeps product-description formatting: tables, lists, headings, external links", () => {
    const html = sanitizeCmsHtml(
      '<h2>Specs</h2><table><thead><tr><th>Key</th></tr></thead><tbody><tr><td colspan="2" onclick="x">Val</td></tr></tbody></table>' +
        '<ul><li><s>old</s> <sup>2</sup></li></ul><a href="https://ok.test">ok</a>',
    );
    expect(html).toContain("<table>");
    expect(html).toContain('<td colspan="2">Val</td>');
    expect(html).toContain("<s>old</s>");
    expect(html).toContain('href="https://ok.test" rel="noopener noreferrer"');
    expect(html).not.toMatch(/onclick/);
  });

  it("escapes stray markup that is not an allowlisted tag", () => {
    expect(sanitizeCmsHtml("a < b <!-- x --> <custom>c</custom>")).toBe("a &lt; b  c");
  });

  it("extracts plain text for meta descriptions", () => {
    expect(htmlToPlainText("<h2>Title</h2><p>Hello&nbsp;<strong>world</strong></p><script>x()</script>")).toBe(
      "Title Hello world",
    );
    expect(htmlToPlainText("<p>abcdefghij</p>", 5)).toBe("abcd…");
  });

  it("wraps plain text paragraphs", () => {
    const html = cmsBodyToSafeHtml("Line one\n\nLine two");
    expect(html).toContain("<p>");
    expect(html).toContain("Line one");
    expect(html).toContain("Line two");
  });
});
