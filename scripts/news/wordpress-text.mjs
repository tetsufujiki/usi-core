import sanitizeHtml from "sanitize-html"

export function stripKnownShortcodes(value = "") {
  return value.replace(/\[\/?vc_(?:row|column|column_text)(?:\s[^\]]*)?\]/gi, "")
}

const escapedSanitizerCharacters = { "&amp;": "&", "&lt;": "<", "&gt;": ">" }

// Use only for plain text fields; React/Next or JSON-LD escapes on output.
export function wordpressPlainText(value = "") {
  const sanitized = sanitizeHtml(stripKnownShortcodes(value), {
    allowedTags: [],
    allowedAttributes: {},
  })
  // The HTML parser already interpreted the source entities. Undo only the
  // sanitizer's own serialization, in a single pass. Do not recursively decode.
  return sanitized.replace(/&(?:amp|lt|gt);/g, (token) => escapedSanitizerCharacters[token])
    .replace(/\s+/g, " ").trim()
}

export function wordpressPlainExcerpt(value = "") {
  // WordPress's automatic truncation can cut an entity and then escape the
  // fragment (e.g. «&#038;#8 […]»). Remove only a fragment right at that marker.
  // Leave complete/literal entities and the corresponding article body untouched.
  return wordpressPlainText(value).replace(/\s*(?:&nbsp|&#(?:\d{0,7}|x[\da-f]{0,6}))\s*(?=\[…\]$)/i, " ").trim()
}
