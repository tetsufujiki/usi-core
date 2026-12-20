"""Check every prerendered NEWS detail in a Next build or exported Cloudflare directory (standard library only)."""

import argparse
import datetime
import json
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://united-studio.com"
PUBLISHER = ORIGIN + "/#organization"
WEBSITE = ORIGIN + "/#website"


class NewsHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.blocks = []
        self.meta = {}
        self.heading = ""
        self.day = None
        self._schema = self._h1 = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name")
            self.meta.setdefault(key, []).append(attrs.get("content"))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self._schema = True
            self.blocks.append("")
        if tag == "h1":
            self._h1 = True
        if tag == "time" and self.day is None:
            self.day = attrs.get("datetime")

    def handle_endtag(self, tag):
        if tag == "script":
            self._schema = False
        if tag == "h1":
            self._h1 = False

    def handle_data(self, data):
        if self._h1:
            self.heading += data
        if self._schema:
            self.blocks[-1] += data


def expect(condition, slug, field):
    if not condition:
        raise ValueError(f"{slug}: {field}")


def expected_image(slug, post, assets):
    if post:
        source = post.get("featuredImage") or {}
        url = urlsplit(source.get("src", ""))
        if url.hostname == "cms.united-studio.com":
            record = assets.get(url.path)
            expect(record and record["status"] == "verified-public", slug, "unverified CMS media")
            return "https://media.united-studio.com/" + record["original"]["key"]
        expect(url.path in ("", "/og-image.jpg"), slug, "unrecognized imported cover")
    else:
        directory = ROOT / "public/news-media/authored" / slug
        covers = list(directory.glob("cover-*.jpg"))
        if covers:
            expect(len(covers) == 1, slug, "ambiguous authored cover")
            return ORIGIN + "/" + covers[0].relative_to(ROOT / "public").as_posix()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("output", nargs="?", type=Path, default=ROOT / ".next/server/app")
    output = parser.parse_args().output
    assets = json.loads((ROOT / "lib/news/cms-media-manifest.json").read_text(encoding="utf-8"))["assets"]
    imported = ROOT / "lib/news/generated/posts.json"
    posts = {post["newSlug"]: post for post in json.loads(imported.read_text(encoding="utf-8"))}
    pages = sorted((output / "news").glob("*.html"))
    if not pages:
        raise ValueError("No prerendered NEWS detail HTML; run next build first.")
    imported_count = 0
    for path in pages:
        slug = unquote(path.stem)
        page = NewsHTML()
        page.feed(path.read_text(encoding="utf-8"))
        url = ORIGIN + "/news/" + quote(slug, safe="")
        expect(len(page.canonicals) == 1 and unquote(page.canonicals[0]) == unquote(url), slug, "canonical")
        markup = [json.loads(block) for block in page.blocks]
        by_type = {node.get("@type"): node for node in markup}
        expect(sum(node.get("@type") == "BlogPosting" for node in markup) == 1, slug, "exactly one BlogPosting")
        article = by_type["BlogPosting"]
        expect(article["@context"] == "https://schema.org", slug, "@context")
        expect(article["url"] == article["mainEntityOfPage"] == url, slug, "article URL and mainEntityOfPage")
        expect(article["@id"] == url + "#article", slug, "@id")
        expect(article["headline"] == page.heading.strip(), slug, "headline vs rendered heading")
        expect(article["datePublished"] == page.day, slug, "datePublished vs rendered time")
        datetime.date.fromisoformat(article["datePublished"])
        expect(article["publisher"] == {"@id": PUBLISHER}, slug, "Publisher ID")
        expect(article["isPartOf"] == {"@id": WEBSITE}, slug, "WebSite ID")
        post = posts.get(slug)
        if post is not None:
            imported_count += 1
            expected = (post.get("modifiedAt") or "")[:10] or None
            expect(article.get("dateModified") == expected, slug, "dateModified vs CMS import")
            expect(article["datePublished"] == post["publishedAt"][:10], slug, "datePublished vs CMS import")
        else:
            expect("dateModified" not in article, slug, "unverified dateModified")
        if article.get("dateModified"):
            datetime.date.fromisoformat(article["dateModified"])
        expect("author" not in article, slug, "unverified author")
        image = expected_image(slug, post, assets)
        expect(article.get("image") == ([image] if image else None), slug, "article image provenance")
        expect(page.meta.get("og:type") == ["article"], slug, "og:type")
        for prefix in ("og", "twitter"):
            expect(page.meta.get(prefix + ":title") == [article["headline"]], slug, prefix + ":title")
            expected_share = image or ORIGIN + "/core-prism-a.jpg"
            expect(page.meta.get(prefix + ":image") == [expected_share], slug, prefix + ":image")
        crumb = by_type.get("BreadcrumbList", {}).get("itemListElement", [])
        expect([item["position"] for item in crumb] == [1, 2, 3], slug, "Breadcrumb positions")
        expect([item["item"] for item in crumb] == [ORIGIN, ORIGIN + "/news", url], slug, "Breadcrumb URLs")
        expect(urlsplit(url).hostname == "united-studio.com", slug, "public host")
    print(f"Validated {len(pages)} NEWS pages ({imported_count} CMS imports).")


if __name__ == "__main__":
    main()
