import sanitizeHtml from "sanitize-html";

/** Limpa no servidor o texto enviado por colunistas: mesmas marcações do editor, sem código. */
export const sanitizeSubmission = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ["p", "h1", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "figure", "figcaption", "hr", "b", "strong", "i", "em", "u", "s", "strike", "a", "br", "img", "mark", "sub", "sup"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener" }) },
  });
