"""Check the released (or staged) entity contract, using only public HTML."""

import argparse
import json
import urllib.request

from html.parser import HTMLParser

CORE = "https://united-studio.com"
ORG = CORE + "/#organization"
REC = "https://rec.united-studio.com"
STORE = REC + "/#localbusiness"
NAME = "USI新河岸音楽工務所"
ADDRESS = {
    "postalCode": "174-0042",
    "addressRegion": "東京都",
    "addressLocality": "板橋区",
    "streetAddress": "東坂下1-19-24 志幸42シャンソン110号室",
    "addressCountry": "JP",
}
PHONE = "+81-3-6682-4537"
ORIGINS = {"core": CORE, **{site: "https://" + site + ".united-studio.com"
                         for site in ("rec", "studio", "utattemita", "yosakoi", "reserve")}}
PAGES = {
    "core": ["/"],
    "rec": ["/", "/faq", "/guide"],
    "studio": ["/", "/vocal-recording", "/audition-recording"],
    "utattemita": ["/"],
    "yosakoi": ["/"],
    "reserve": ["/", "/reviews"],
}


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.canonical = []
        self.inside = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "link" and attr.get("rel") == "canonical":
            self.canonical.append(attr.get("href"))
        if tag == "script" and attr.get("type") == "application/ld+json":
            self.blocks.append("")
            self.inside = True

    def handle_data(self, data):
        if self.inside:
            self.blocks[-1] += data

    def handle_endtag(self, tag):
        if tag == "script":
            self.inside = False


def nodes(value):
    if isinstance(value, list):
        for item in value:
            yield from nodes(item)
    elif isinstance(value, dict):
        yield value
        for item in value.values():
            yield from nodes(item)


def need(condition, field):
    if not condition:
        raise ValueError(field)


def verify(site, path, fetch_base):
    expected = ORIGINS[site]
    page = Markup()
    req = urllib.request.Request(fetch_base + path, headers={"User-Agent": "USI-Schema-Contract/1.0"})
    with urllib.request.urlopen(req, timeout=15) as response:
        need(response.status == 200, "HTTP status")
        page.feed(response.read().decode("utf-8"))
    need(len(page.canonical) == 1 and page.canonical[0].rstrip("/") == (expected + path).rstrip("/"), "canonical")
    all_nodes = [node for block in page.blocks for node in nodes(json.loads(block))]

    def entity(kind, node_id):
        found = [n for n in all_nodes if n.get("@type") == kind and n.get("@id") == node_id and n.get("name")]
        need(len(found) == 1, "expected a single definition: " + node_id)
        return found[0]

    need(not any(n.get("@type") in ("Review", "AggregateRating") or "aggregateRating" in n for n in all_nodes), "unexpected self-serving review markup")
    if path == "/" or site == "reserve" or site == "rec":
        website = entity("WebSite", expected + "/#website")
        need(website["publisher"]["@id"] == ORG, "website publisher")
    if site == "core":
        org = entity("Organization", ORG)
        need(org["name"] == "ユナイテッドスタジオ株式会社", "legal name")
        need(not any("united-studio.com" in value for value in org.get("sameAs", [])), "first-party sameAs")
    if site in ("studio", "rec") and (site == "rec" or path == "/"):
        business = entity("LocalBusiness", STORE)
        need(business["name"] == NAME and business["telephone"] == PHONE, "store name / phone")
        need(all(business["address"][k] == v for k, v in ADDRESS.items()), "store address")
        need(business["url"].rstrip("/") == REC, "store URL")
        need(business["parentOrganization"]["@id"] == ORG, "store ownership")
        need(not any(k in business for k in ("openingHoursSpecification", "priceRange")), "unverified uniform hours or price")
    if site == "rec":
        home = [n for n in all_nodes if n.get("@type") == "WebPage" and n.get("@id") == REC + "/#webpage"]
        need(len(home) == (1 if path == "/" else 0), "HOME WebPage scope")
        need(entity("Service", REC + "/#service")["provider"]["@id"] == ORG, "recording provider")
    if site in ("yosakoi", "utattemita") or (site == "studio" and path != "/"):
        service_id = expected + path + "#service"
        service = entity("Service", service_id)
        need(service["provider"]["@id"] == (ORG if site == "yosakoi" else STORE), "service provider")
        need("offers" not in service, "price/availability without verified source")
    if site == "reserve":
        need(website["about"]["@id"] == STORE, "reservation studio")
    print(site + " " + path + " OK")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", required=True, action="append", choices=PAGES)
    parser.add_argument("--origin", action="append", default=[], help="Optional preview override: studio=http://127.0.0.1:3000")
    args = parser.parse_args()
    origins = dict(item.split("=", 1) for item in args.origin)
    errors = 0
    for site in args.site:
        for path in PAGES[site]:
            try:
                verify(site, path, origins.get(site, ORIGINS[site]).rstrip("/"))
            except (OSError, ValueError, KeyError, TypeError) as exc:
                errors += 1
                print(site + " " + path + " FAIL: " + str(exc))
    raise SystemExit(int(bool(errors)))


if __name__ == "__main__":
    main()
