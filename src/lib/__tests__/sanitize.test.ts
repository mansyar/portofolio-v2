import { describe, expect, it } from "vitest";
import { sanitizeHtml } from "../sanitize";

/**
 * Pins the allow/block contract of `sanitizeHtml` (the XSS guard on the blog
 * render path in `src/routes/blog.$slug.tsx`) before the pending
 * isomorphic-dompurify 2 -> 4 major bump is reviewed. Assertions favour
 * security outcomes (dangerous markup absent, allowed markup present) over
 * exact serialisation, except for simple passthroughs DOMPurify preserves.
 */
describe("sanitizeHtml", () => {
  describe("allowed markup survives", () => {
    it("passes plain text through unchanged", () => {
      expect(sanitizeHtml("plain text, no markup")).toBe("plain text, no markup");
    });

    it("preserves paragraphs and inline formatting", () => {
      expect(sanitizeHtml("<p>Hello <strong>bold</strong> and <em>italic</em></p>")).toBe(
        "<p>Hello <strong>bold</strong> and <em>italic</em></p>"
      );
      expect(sanitizeHtml("<p>a <u>underlined</u> <s>struck</s> <code>x = 1</code></p>")).toBe(
        "<p>a <u>underlined</u> <s>struck</s> <code>x = 1</code></p>"
      );
    });

    it("preserves every heading level", () => {
      for (const level of [1, 2, 3, 4, 5, 6]) {
        const html = `<h${level}>Title</h${level}>`;
        expect(sanitizeHtml(html), html).toBe(html);
      }
    });

    it("preserves lists, blockquotes, and code blocks", () => {
      expect(sanitizeHtml("<ul><li>one</li><li>two</li></ul>")).toBe(
        "<ul><li>one</li><li>two</li></ul>"
      );
      expect(sanitizeHtml("<ol><li>first</li></ol>")).toBe("<ol><li>first</li></ol>");

      const quote = sanitizeHtml("<blockquote><p>quoted</p></blockquote>");
      expect(quote).toContain("<blockquote>");
      expect(quote).toContain("<p>quoted</p>");

      const code = sanitizeHtml("<pre><code>const x = 1;</code></pre>");
      expect(code).toContain("<pre>");
      expect(code).toContain("<code>const x = 1;</code>");
    });

    it("preserves tables", () => {
      const html = sanitizeHtml(
        "<table><thead><tr><th>Name</th></tr></thead>" +
          "<tbody><tr><td>Ada</td></tr></tbody></table>"
      );

      expect(html).toContain("<table>");
      expect(html).toContain("<th>Name</th>");
      expect(html).toContain("<td>Ada</td>");
    });

    it("preserves divs, spans, breaks, and rules", () => {
      const html = sanitizeHtml("<div><span>inline</span></div><p>line<br>break</p><hr>");

      expect(html).toContain("<div>");
      expect(html).toContain("<span>inline</span>");
      expect(html).toContain("<br>");
      expect(html).toContain("<hr>");
    });

    it("keeps safe link schemes", () => {
      for (const href of [
        "https://example.com/page",
        "http://example.com/page",
        "mailto:me@example.com",
        "/contact",
        "#section",
      ]) {
        const html = sanitizeHtml(`<a href="${href}">link</a>`);
        expect(html, href).toContain(`href="${href}"`);
      }
    });

    it("keeps target, rel, and title on links", () => {
      const html = sanitizeHtml(
        '<a href="https://example.com" target="_blank" rel="noopener noreferrer" title="Example">link</a>'
      );

      expect(html).toContain('href="https://example.com"');
      expect(html).toContain('target="_blank"');
      expect(html).toContain('rel="noopener noreferrer"');
      expect(html).toContain('title="Example"');
    });

    it("keeps src, alt, dimensions, and title on images", () => {
      const html = sanitizeHtml(
        '<img src="https://example.com/cat.jpg" alt="A cat" width="640" height="480" title="Cat">'
      );

      expect(html).toContain('src="https://example.com/cat.jpg"');
      expect(html).toContain('alt="A cat"');
      expect(html).toContain('width="640"');
      expect(html).toContain('height="480"');
      expect(html).toContain('title="Cat"');
    });

    it("keeps class, id, and title on allowed elements", () => {
      const html = sanitizeHtml('<p class="lead" id="intro" title="Introduction">text</p>');

      expect(html).toContain('class="lead"');
      expect(html).toContain('id="intro"');
      expect(html).toContain('title="Introduction"');
    });

    it("keeps data-URI images, which DOMPurify permits for img src", () => {
      const html = sanitizeHtml('<img src="data:image/png;base64,iVBORw0KGgo=" alt="dot">');

      expect(html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    });

    it("normalises uppercase allowed tags", () => {
      expect(sanitizeHtml("<P>Hi</P>")).toContain("<p>Hi</p>");
    });

    it("decodes numeric character references and re-encodes named ones", () => {
      expect(sanitizeHtml("<p>Fish &amp; Chips &lt;3 &#65;</p>")).toBe(
        "<p>Fish &amp; Chips &lt;3 A</p>"
      );
    });

    it("preserves whitespace inside preformatted blocks verbatim", () => {
      expect(sanitizeHtml("<pre>  keep\n  lines</pre>")).toBe("<pre>  keep\n  lines</pre>");
    });
  });

  describe("dangerous markup is stripped", () => {
    it("removes script elements and their contents", () => {
      const html = sanitizeHtml('<p>before</p><script>alert("xss")</script><p>after</p>');

      expect(html).not.toContain("<script");
      expect(html).not.toContain("alert");
      expect(html).toContain("<p>before</p>");
      expect(html).toContain("<p>after</p>");
    });

    it("removes uppercase and mixed-case script elements", () => {
      for (const payload of ['<SCRIPT>alert("xss")</SCRIPT>', "<ScRiPt>alert(1)</sCrIpT>"]) {
        const html = sanitizeHtml(payload);
        expect(html, payload).not.toMatch(/<script/i);
        expect(html, payload).not.toContain("alert");
      }
    });

    it("removes style elements", () => {
      const html = sanitizeHtml("<style>p { color: red; }</style><p>hi</p>");

      expect(html).not.toContain("<style");
      expect(html).toContain("<p>hi</p>");
    });

    it("removes embedded-content and form elements outside the allowlist", () => {
      const html = sanitizeHtml(
        '<iframe src="https://evil.example"></iframe>' +
          '<form action="https://evil.example"><input type="text" name="x">' +
          "<button>Send</button></form><p>hi</p>"
      );

      expect(html).not.toContain("<iframe");
      expect(html).not.toContain("evil.example");
      expect(html).not.toContain("<form");
      expect(html).not.toContain("<input");
      expect(html).not.toContain("<button");
      expect(html).toContain("<p>hi</p>");
    });

    it("removes object and embed, keeping only fallback text", () => {
      const object = sanitizeHtml(
        '<object data="https://evil.example/plugin.swf">fallback text</object><p>hi</p>'
      );
      expect(object).not.toContain("<object");
      expect(object).not.toContain("evil.example");
      expect(object).toContain("fallback text");
      expect(object).toContain("<p>hi</p>");

      const embed = sanitizeHtml('<embed src="https://evil.example/plugin.swf"><p>hi</p>');
      expect(embed).not.toContain("<embed");
      expect(embed).not.toContain("evil.example");
      expect(embed).toBe("<p>hi</p>");
    });

    it("removes select and textarea controls, keeping their text", () => {
      const html = sanitizeHtml(
        "<select><option>Choice</option></select><textarea>typed words</textarea><p>hi</p>"
      );

      expect(html).not.toContain("<select");
      expect(html).not.toContain("<option");
      expect(html).not.toContain("<textarea");
      expect(html).toContain("Choice");
      expect(html).toContain("typed words");
      expect(html).toContain("<p>hi</p>");
    });

    it("strips unknown tags but keeps their text", () => {
      const html = sanitizeHtml("<section><custom-tag>kept</custom-tag></section>");

      expect(html).not.toContain("<section");
      expect(html).not.toContain("<custom-tag");
      expect(html).toContain("kept");
    });

    it("strips event-handler attributes from allowed tags", () => {
      const html = sanitizeHtml('<p onclick="alert(1)" onmouseover="alert(2)">hi</p>');

      expect(html).not.toMatch(/\son\w+\s*=/i);
      expect(html).not.toContain("alert");
      expect(html).toContain("<p>hi</p>");
    });

    it("strips onerror from images while keeping the image", () => {
      const html = sanitizeHtml('<img src="photo.jpg" alt="Photo" onerror="alert(1)">');

      expect(html).not.toMatch(/\son\w+\s*=/i);
      expect(html).not.toContain("alert");
      expect(html).toContain('<img src="photo.jpg"');
    });

    it("strips svg and math payloads, including mutation-XSS shapes", () => {
      const svg = sanitizeHtml('<svg onload="alert(1)"><circle r="4"></circle></svg><p>hi</p>');
      expect(svg).not.toContain("<svg");
      expect(svg).not.toMatch(/\son\w+\s*=/i);

      const math = sanitizeHtml(
        "<math><mtext><table><mglyph><style><!--</style>" +
          '<img src="x" onerror="alert(1)"></mglyph></table></mtext></math>'
      );
      expect(math).not.toMatch(/<script/i);
      expect(math).not.toMatch(/\son\w+\s*=/i);
      expect(math).not.toContain("<mglyph");
      expect(math).not.toContain("<math");
    });

    it("strips javascript: hrefs in plain, cased, spaced, and entity-encoded forms", () => {
      for (const href of [
        "javascript:alert(1)",
        "JaVaScRiPt:alert(1)",
        " javascript:alert(1)",
        "java&#115;cript:alert(1)",
        "&#x6A;avascript:alert(1)",
      ]) {
        const html = sanitizeHtml(`<a href="${href}">click</a>`);
        const lowered = html.toLowerCase();
        expect(html, href).not.toContain("href=");
        expect(lowered, href).not.toContain("javascript");
        expect(lowered, href).not.toContain("alert");
        expect(html, href).toContain("click");
      }
    });

    it("strips other executable and inline-data link schemes", () => {
      for (const href of [
        "vbscript:msgbox(1)",
        "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
        "file:///etc/passwd",
      ]) {
        const html = sanitizeHtml(`<a href="${href}">click</a>`);
        expect(html, href).not.toContain("href=");
        expect(html, href).toContain("click");
      }
    });

    it("strips dangerous image sources", () => {
      const html = sanitizeHtml('<img src="javascript:alert(1)" alt="x">');

      expect(html).not.toContain("javascript:");
      expect(html).not.toContain("alert");
    });

    it("strips style attributes and data-* attributes", () => {
      const html = sanitizeHtml('<p style="color: red" data-tracking="x" data-id="42">hi</p>');

      expect(html).not.toContain("style=");
      expect(html).not.toContain("data-tracking");
      expect(html).not.toContain("data-id=");
      expect(html).toContain("<p>hi</p>");
    });

    it("strips attributes outside the allowlist such as ping, download, and srcset", () => {
      const link = sanitizeHtml(
        '<a href="https://example.com" ping="https://evil.example" download hreflang="en">link</a>'
      );
      expect(link).toContain('href="https://example.com"');
      expect(link).not.toContain("ping=");
      expect(link).not.toContain("download");
      expect(link).not.toContain("hreflang=");

      const img = sanitizeHtml('<img src="a.jpg" srcset="evil.jpg 1x, other.jpg 2x">');
      expect(img).toContain('src="a.jpg"');
      expect(img).not.toContain("srcset=");
    });

    it("strips xlink:href pointing at a javascript: URL", () => {
      const html = sanitizeHtml(
        '<a href="https://example.com" xlink:href="javascript:alert(1)">link</a>'
      );

      expect(html).not.toContain("xlink");
      expect(html).not.toContain("javascript");
      expect(html).toContain('href="https://example.com"');
    });

    it("removes HTML comments", () => {
      const html = sanitizeHtml("<!-- secret note --><p>hi</p>");

      expect(html).not.toContain("secret note");
      expect(html).not.toContain("<!--");
      expect(html).toContain("<p>hi</p>");
    });
  });

  describe("malformed and empty input", () => {
    it("returns an empty string for empty input", () => {
      expect(sanitizeHtml("")).toBe("");
    });

    it("returns an empty string for nullish runtime input", () => {
      // The signature requires a string, but stored content is not guaranteed
      // to be one at runtime; the guard in sanitizeHtml handles falsy input.
      // The casts exist only to probe that runtime guard from a typed suite.
      expect(sanitizeHtml(null as unknown as string)).toBe("");
      expect(sanitizeHtml(undefined as unknown as string)).toBe("");
    });

    it("handles whitespace-only input without throwing", () => {
      expect(() => sanitizeHtml("  \n\t ")).not.toThrow();
      expect(sanitizeHtml("  \n\t ").trim()).toBe("");
    });

    it("escapes stray angle brackets in plain text", () => {
      const html = sanitizeHtml("1 < 2 and 3 > 2");

      expect(() => sanitizeHtml("1 < 2 and 3 > 2")).not.toThrow();
      expect(html).toContain("&lt;");
      expect(html).toContain("1");
      expect(html).toContain("2");
    });

    it("closes unclosed tags instead of throwing", () => {
      const html = sanitizeHtml("<p>unclosed <strong>text");

      expect(html).toContain("<p>unclosed");
      expect(html).toContain("<strong>text</strong>");
      expect(html).toContain("</p>");
    });

    it("repairs mismatched nesting without throwing", () => {
      const html = sanitizeHtml("<p><strong>bold</p>after</strong>");

      expect(html).toContain("bold");
      expect(html).toContain("after");
      expect(html).not.toMatch(/<script/i);
    });

    it("neutralises broken tag fragments", () => {
      const html = sanitizeHtml("<<<scr<script>ipt>alert(1)</script>");

      expect(html).not.toMatch(/<script/i);
      expect(html).not.toMatch(/\son\w+\s*=/i);
    });

    it("handles an unterminated tag at end of input without throwing", () => {
      expect(() => sanitizeHtml('<p>hi <img src="x.png"')).not.toThrow();
      expect(typeof sanitizeHtml('<p>hi <img src="x.png"')).toBe("string");
    });
  });
});
