import assert from "node:assert/strict"
import { test } from "node:test"
import { wordpressPlainText, wordpressPlainExcerpt } from "./wordpress-text.mjs"

test("remove markup and decode a mixed WordPress title exactly one level", () => {
  assert.equal(wordpressPlainText("[vc_row]<b>音&#038;歌</b> &#8217; &quot;Q&quot; &copy;[/vc_row]"), "音&歌 ’ \"Q\" ©")
  assert.equal(wordpressPlainText("&amp;amp; &amp;lt; &amp;#039;"), "&amp; &lt; &#039;")
  assert.equal(wordpressPlainText("<script>alert(1)</script>&lt;script&gt;"), "<script>")
})

test("remove only truncated fragments before the WordPress excerpt marker", () => {
  for (const fragment of ["nbsp", "#", "#8", "#xF"]) {
    assert.equal(wordpressPlainExcerpt(`<p>記事 &#038;${fragment} [&hellip;]</p>`), "記事 […]")
  }
  assert.equal(wordpressPlainExcerpt("<p>Smile &#038; Silence</p>"), "Smile & Silence")
  assert.equal(wordpressPlainExcerpt("<p>The spelling &amp;nbsp; [&hellip;]</p>"), "The spelling &nbsp; […]")
  assert.equal(wordpressPlainExcerpt("<p>A &#038;#8 example [&hellip;]</p>"), "A &#8 example […]")
})
