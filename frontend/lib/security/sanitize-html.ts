import sanitizeHtml from "sanitize-html";
import { normalizeMediaUrl } from "@/lib/media";

export function sanitizeArticleHtml(
  dirty: string | null | undefined,
): string {
  return sanitizeHtml(dirty ?? "", {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "blockquote",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "figure",
      "figcaption",
      "code",
      "pre",
      "hr",
    ],
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https"],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      a: (_tagName, attribs) => {
        const href = attribs.href ?? "";
        if (href.startsWith("http://") || href.startsWith("https://")) {
          return {
            tagName: "a",
            attribs: { ...attribs, rel: "noopener noreferrer" },
          };
        }
        return { tagName: "a", attribs };
      },
      img: (_tagName, attribs) => {
        const src = normalizeMediaUrl(attribs.src, "");
        return {
          tagName: "img",
          attribs: { ...attribs, src: src || "/placeholder-news.svg" },
        };
      },
    },
  });
}
