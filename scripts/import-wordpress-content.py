import hashlib
import html
import json
import re
import struct
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, urljoin, urlsplit, urlunsplit
from urllib.error import HTTPError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
API = "https://www.drpranjal.com/wp-json/wp/v2"
SITE = "https://www.drpranjal.com"
MEDIA_DIR = ROOT / "public" / "images" / "site-content"
DATA_FILE = ROOT / "src" / "data" / "wordpress-content.json"
PAGE_EXCLUSIONS = {"about-us", "blog", "contact-us", "gallery", "home", "thanks"}
IMAGE_EXTENSIONS = {".avif", ".gif", ".jpeg", ".jpg", ".png", ".webp"}
ALLOWED_TAGS = {
    "a", "blockquote", "br", "caption", "figure", "figcaption", "h2", "h3",
    "h4", "h5", "hr", "img", "li", "ol", "p", "strong", "b", "em", "i",
    "u", "s", "ul", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
}
VOID_TAGS = {"br", "hr", "img"}
DROP_CONTENT_TAGS = {"embed", "form", "noscript", "object", "script", "style", "svg"}
WP_HOSTS = {"drpranjal.com", "www.drpranjal.com"}


def fetch_json(url):
    request = Request(url, headers={"User-Agent": "DrPranjalSiteMigration/1.0"})
    with urlopen(request, timeout=60) as response:
        if response.status != 200:
            raise RuntimeError(f"WordPress API returned {response.status}: {url}")
        return json.load(response)


def fetch_collection(endpoint, fields):
    query = f"{endpoint}?per_page=100&_fields={quote(fields, safe=',')}"
    return fetch_json(f"{API}/{query}")


def normalize_image_url(value):
    value = html.unescape(value.strip())
    if not value or value.startswith("data:"):
        return None

    parsed = urlsplit(urljoin(f"{SITE}/", value))
    path = parsed.path
    if Path(path).suffix.lower() not in IMAGE_EXTENSIONS:
        return None
    if parsed.scheme not in {"http", "https"} or parsed.hostname not in WP_HOSTS:
        raise ValueError(f"Image URL is not hosted on the source site: {value}")

    return urlunsplit(("https", parsed.netloc.lower(), path, "", ""))


class ImageCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        candidates = []

        if tag == "img":
            candidates.extend(
                values.get(name, "")
                for name in ("src", "data-src", "data-lazy-src", "data-original")
            )
        elif tag == "a":
            candidates.append(values.get("href", ""))

        for value in candidates:
            url = normalize_image_url(value)
            if url:
                self.urls.add(url)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)


def collect_image_urls(entries):
    urls = set()
    for entry in entries:
        raw_html = entry.get("content", {}).get("rendered", "")
        collector = ImageCollector()
        collector.feed(raw_html)
        collector.close()
        urls.update(collector.urls)
    return urls


def image_dimensions(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return struct.unpack(">II", data[16:24])

    if data[:3] == b"GIF":
        return struct.unpack("<HH", data[6:10])

    if data[:2] == b"BM" and len(data) >= 26:
        width, height = struct.unpack("<ii", data[18:26])
        return abs(width), abs(height)

    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        chunk = data[12:16]
        if chunk == b"VP8X" and len(data) >= 30:
            width = int.from_bytes(data[24:27], "little") + 1
            height = int.from_bytes(data[27:30], "little") + 1
            return width, height
        if chunk == b"VP8L" and len(data) >= 25 and data[20] == 0x2F:
            bits = int.from_bytes(data[21:25], "little")
            return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
        if chunk == b"VP8 " and len(data) >= 30:
            marker = data.find(b"\x9d\x01\x2a", 20, 32)
            if marker >= 0:
                width, height = struct.unpack("<HH", data[marker + 3 : marker + 7])
                return width & 0x3FFF, height & 0x3FFF

    if data[:2] == b"\xff\xd8":
        offset = 2
        start_of_frame = {
            0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
            0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF,
        }
        while offset + 9 < len(data):
            if data[offset] != 0xFF:
                offset += 1
                continue
            marker = data[offset + 1]
            offset += 2
            if marker in {0xD8, 0xD9} or 0xD0 <= marker <= 0xD7:
                continue
            segment_length = int.from_bytes(data[offset : offset + 2], "big")
            if marker in start_of_frame:
                height = int.from_bytes(data[offset + 3 : offset + 5], "big")
                width = int.from_bytes(data[offset + 5 : offset + 7], "big")
                return width, height
            offset += segment_length

    raise ValueError("Unsupported or invalid image format")


def asset_name(url):
    parsed = urlsplit(url)
    stem = Path(parsed.path).stem
    stem = re.sub(r"[^a-zA-Z0-9-]+", "-", stem).strip("-").lower() or "image"
    suffix = Path(parsed.path).suffix.lower()
    digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:10]
    return f"{stem}-{digest}{suffix}"


def download_image(url):
    path = MEDIA_DIR / asset_name(url)
    if not path.exists():
        request = Request(url, headers={"User-Agent": "DrPranjalSiteMigration/1.0"})
        try:
            response = urlopen(request, timeout=60)
        except HTTPError as error:
            if error.code == 404:
                print(f"Warning: source image no longer exists and was skipped: {url}")
                return None
            raise
        with response:
            if response.status != 200:
                raise RuntimeError(f"Image download returned {response.status}: {url}")
            content_type = response.headers.get_content_type()
            if not content_type.startswith("image/"):
                raise ValueError(f"Unexpected media type {content_type}: {url}")
            data = response.read()
        width, height = image_dimensions(data)
        if width <= 0 or height <= 0:
            raise ValueError(f"Invalid image dimensions {width}x{height}: {url}")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    else:
        data = path.read_bytes()
        width, height = image_dimensions(data)

    return {
        "src": "/" + path.relative_to(ROOT / "public").as_posix(),
        "width": width,
        "height": height,
        "alt": Path(urlsplit(url).path).stem.replace("-", " ").strip(),
    }


class SafeContentParser(HTMLParser):
    def __init__(self, images, route_slugs):
        super().__init__(convert_charrefs=True)
        self.images = images
        self.route_slugs = route_slugs
        self.root = {"children": []}
        self.stack = [("root", self.root)]
        self.dropped = []

    def current_children(self):
        return self.stack[-1][1]["children"]

    def append(self, node):
        self.current_children().append(node)

    def internal_href(self, value):
        value = value.strip()
        if value.startswith("#") or value.startswith(("mailto:", "tel:")):
            return value

        parsed = urlsplit(urljoin(f"{SITE}/", value))
        if parsed.scheme not in {"http", "https"}:
            return None
        if parsed.hostname not in WP_HOSTS:
            return urlunsplit(parsed)

        image_url = normalize_image_url(value)
        if image_url and image_url in self.images:
            return self.images[image_url]["src"]

        path = parsed.path
        if path.startswith("/new/"):
            path = path[4:]
        route = path.strip("/").split("/", 1)[0]
        if route == "contact-us":
            return "/#contact"
        if route == "about-us":
            return "/#doctor"
        if route in {"category", "author"} or re.fullmatch(r"\d{4}(?:/\d{2}){0,2}", route):
            return "/blog/"
        if route in self.route_slugs:
            return f"/{route}/"
        if route in {"blog", "gallery", "treatments"}:
            return f"/{route}/"
        return path or "/"

    def add_video_link(self, value):
        parsed = urlsplit(value)
        if parsed.hostname not in {"youtube.com", "www.youtube.com", "youtube-nocookie.com"}:
            return
        video_id = re.search(r"/embed/([A-Za-z0-9_-]+)", parsed.path)
        if not video_id:
            return

        anchor = {
            "type": "element",
            "tag": "a",
            "attributes": {
                "href": f"https://www.youtube.com/watch?v={video_id.group(1)}",
                "target": "_blank",
                "rel": "noopener noreferrer",
            },
            "children": [{"type": "text", "text": "Watch the embedded video on YouTube"}],
        }
        self.append({"type": "element", "tag": "p", "attributes": {}, "children": [anchor]})

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if self.dropped:
            if tag in DROP_CONTENT_TAGS or tag == "iframe":
                self.dropped.append(tag)
            return

        if tag == "iframe":
            self.add_video_link(values.get("src", ""))
            self.dropped.append(tag)
            return
        if tag in DROP_CONTENT_TAGS:
            self.dropped.append(tag)
            return

        output_tag = "h2" if tag == "h1" else tag
        node = None
        if output_tag in ALLOWED_TAGS:
            safe_attrs = {}
            if tag == "a":
                href = self.internal_href(values.get("href", ""))
                if href:
                    safe_attrs["href"] = href
                if values.get("target") == "_blank":
                    safe_attrs["target"] = "_blank"
                    safe_attrs["rel"] = "noopener noreferrer"
            elif tag == "img":
                source = values.get("src") or values.get("data-src") or values.get("data-lazy-src")
                image_url = normalize_image_url(source or "")
                if image_url not in self.images:
                    return
                image = self.images[image_url]
                safe_attrs = {
                    "src": image["src"],
                    "alt": values.get("alt", "").strip() or image["alt"],
                    "width": str(image["width"]),
                    "height": str(image["height"]),
                }
            elif tag in {"ol"} and values.get("start", "").isdigit():
                safe_attrs["start"] = values["start"]
            elif tag in {"td", "th"}:
                for name in ("colspan", "rowspan"):
                    if values.get(name, "").isdigit():
                        safe_attrs[name] = values[name]

            node = {
                "type": "element",
                "tag": output_tag,
                "attributes": safe_attrs,
                "children": [],
            }
            self.append(node)

        if tag not in VOID_TAGS:
            self.stack.append((tag, node or self.stack[-1][1]))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if self.dropped:
            for index in range(len(self.dropped) - 1, -1, -1):
                if self.dropped[index] == tag:
                    del self.dropped[index:]
                    break
            return

        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                return

    def handle_data(self, data):
        if self.dropped:
            return
        if not data.strip():
            return
        text = re.sub(r"\s+", " ", data.replace("\xa0", " "))
        if text:
            self.append({"type": "text", "text": text})


def parse_content(raw_html, images, route_slugs):
    parser = SafeContentParser(images, route_slugs)
    parser.feed(raw_html or "")
    parser.close()
    return clean_nodes(parser.root["children"])


def clean_nodes(nodes):
    cleaned = []
    for node in nodes:
        if node["type"] == "element":
            node["children"] = clean_nodes(node["children"])
            if node["tag"] not in VOID_TAGS and not node["children"]:
                continue
        cleaned.append(node)
    return cleaned


def plain_text(raw_html):
    chunks = []

    class TextParser(HTMLParser):
        def handle_data(self, data):
            chunks.append(data)

    parser = TextParser(convert_charrefs=True)
    parser.feed(raw_html or "")
    parser.close()
    return re.sub(r"\s+", " ", html.unescape(" ".join(chunks))).strip()


def walk_images(nodes):
    for node in nodes:
        if node["type"] == "element":
            if node["tag"] == "img":
                yield node["attributes"]
            yield from walk_images(node["children"])


def featured_media_url(entry, media_by_id):
    media = media_by_id.get(entry.get("featured_media"))
    if not media:
        return None, ""
    return media.get("source_url"), media.get("alt_text", "")


def source_seo_fields(entry, downloaded):
    yoast = entry.get("yoast_head_json") or {}
    fields = {}
    string_fields = {
        "seoTitle": "title",
        "metaDescription": "description",
        "ogTitle": "og_title",
        "ogDescription": "og_description",
        "ogLocale": "og_locale",
        "ogSiteName": "og_site_name",
    }

    for output_name, source_name in string_fields.items():
        value = yoast.get(source_name)
        if isinstance(value, str) and value.strip():
            fields[output_name] = html.unescape(value.strip())

    if yoast.get("og_type") in {"article", "website"}:
        fields["ogType"] = yoast["og_type"]
    if yoast.get("twitter_card") in {"summary", "summary_large_image"}:
        fields["twitterCard"] = yoast["twitter_card"]

    canonical = yoast.get("canonical")
    if isinstance(canonical, str) and canonical.strip():
        parsed = urlsplit(urljoin(f"{SITE}/", canonical))
        if parsed.scheme not in {"http", "https"} or parsed.hostname not in WP_HOSTS:
            raise ValueError(f"Canonical URL is not hosted on the source site: {canonical}")
        fields["canonicalPath"] = parsed.path or "/"

    robots = yoast.get("robots") or {}
    if robots.get("index") in {"index", "noindex"}:
        fields["robotsIndex"] = robots["index"] == "index"
    if robots.get("follow") in {"follow", "nofollow"}:
        fields["robotsFollow"] = robots["follow"] == "follow"
    if robots.get("max-image-preview") in {"none", "standard", "large"}:
        fields["robotsMaxImagePreview"] = robots["max-image-preview"]
    for output_name, source_name in (
        ("robotsMaxSnippet", "max-snippet"),
        ("robotsMaxVideoPreview", "max-video-preview"),
    ):
        try:
            fields[output_name] = int(robots[source_name])
        except (KeyError, TypeError, ValueError):
            continue

    og_images = yoast.get("og_image")
    image = next(
        (
            candidate
            for candidate in (og_images if isinstance(og_images, list) else [])
            if isinstance(candidate, dict) and candidate.get("url")
        ),
        None,
    )
    if image:
        normalized = normalize_image_url(image["url"])
        if normalized and normalized in downloaded:
            fields["ogImage"] = downloaded[normalized]

    published_at = entry.get("date_gmt")
    if isinstance(published_at, str) and published_at and not published_at.startswith("0000-"):
        fields["publishedAtUtc"] = published_at.replace("T", " ").removesuffix("Z")

    updated_at = entry.get("modified_gmt")
    if isinstance(updated_at, str) and updated_at and not updated_at.startswith("0000-"):
        fields["updatedAt"] = updated_at.replace("T", " ").removesuffix("Z")

    return fields


def existing_featured_images():
    if not DATA_FILE.exists():
        return {}

    existing = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    featured_images = {}
    for collection in ("posts", "treatments"):
        for entry in existing.get(collection, []):
            image = entry.get("featuredImage")
            if not isinstance(image, dict):
                continue
            src = image.get("src")
            if not isinstance(src, str) or not src.startswith("/images/site-content/"):
                continue
            image_path = ROOT / "public" / src.lstrip("/")
            if image_path.is_file():
                featured_images[entry["slug"]] = image
    return featured_images


def main():
    preserved_featured_images = existing_featured_images()
    post_fields = (
        "id,slug,date,date_gmt,modified_gmt,title,excerpt,content,featured_media,"
        "categories,yoast_head_json"
    )
    page_fields = (
        "id,slug,date,date_gmt,modified_gmt,title,excerpt,content,featured_media,"
        "yoast_head_json"
    )
    posts = fetch_collection("posts", post_fields)
    pages = fetch_collection("pages", page_fields)
    categories = fetch_collection("categories", "id,name,slug")
    category_names = {item["id"]: html.unescape(item["name"]) for item in categories}

    treatments = [page for page in pages if page["slug"] not in PAGE_EXCLUSIONS]
    gallery_page = next((page for page in pages if page["slug"] == "gallery"), None)
    if gallery_page is None:
        raise RuntimeError("The live WordPress gallery page was not found")

    route_slugs = {entry["slug"] for entry in posts + pages}
    collisions = {post["slug"] for post in posts} & {page["slug"] for page in treatments}
    if collisions:
        raise RuntimeError(f"Blog and treatment slugs overlap: {sorted(collisions)}")

    media_ids = sorted(
        {
            entry["featured_media"]
            for entry in posts + pages
            if entry.get("featured_media")
        }
    )
    media_by_id = {}
    if media_ids:
        query = quote(",".join(str(media_id) for media_id in media_ids), safe=",")
        media_items = fetch_json(
            f"{API}/media?include={query}&per_page=100"
            "&_fields=id,source_url,alt_text,media_details"
        )
        media_by_id = {item["id"]: item for item in media_items}

    source_entries = posts + pages
    image_urls = collect_image_urls(source_entries)
    for entry in source_entries:
        url, _ = featured_media_url(entry, media_by_id)
        if url:
            normalized = normalize_image_url(url)
            if normalized:
                image_urls.add(normalized)
        for image in (entry.get("yoast_head_json") or {}).get("og_image", []):
            if isinstance(image, dict) and image.get("url"):
                normalized = normalize_image_url(image["url"])
                if normalized:
                    image_urls.add(normalized)

    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    sorted_image_urls = sorted(image_urls)
    with ThreadPoolExecutor(max_workers=6) as executor:
        downloaded_results = dict(
            zip(sorted_image_urls, executor.map(download_image, sorted_image_urls))
        )
    downloaded = {
        url: image for url, image in downloaded_results.items() if image is not None
    }

    data = {"posts": [], "treatments": [], "sitePages": [], "galleryImages": []}
    preserved_featured_count = 0

    for post in posts:
        content = parse_content(
            post.get("content", {}).get("rendered", ""), downloaded, route_slugs
        )
        image_url, image_alt = featured_media_url(post, media_by_id)
        featured = None
        if image_url:
            normalized = normalize_image_url(image_url)
            featured = downloaded.get(normalized)
            if featured:
                featured = {**featured, "alt": image_alt or featured["alt"]}
        if not featured:
            first_image = next(walk_images(content), None)
            if first_image:
                featured = {
                    key: first_image[key]
                    for key in ("src", "alt", "width", "height")
                }
        if not featured:
            featured = preserved_featured_images.get(post["slug"])
            if featured:
                preserved_featured_count += 1

        excerpt = plain_text(post.get("excerpt", {}).get("rendered", ""))
        if not excerpt:
            excerpt = plain_text(post.get("content", {}).get("rendered", ""))[:220]
        category = next(
            (
                category_names[category_id]
                for category_id in post.get("categories", [])
                if category_id in category_names
            ),
            "Neurosurgery",
        )
        data["posts"].append(
            {
                "slug": post["slug"],
                "title": html.unescape(post["title"]["rendered"]),
                "date": post.get("date", "")[:10],
                "category": category,
                "excerpt": excerpt,
                "featuredImage": featured,
                "content": content,
                **source_seo_fields(post, downloaded),
            }
        )

    for page in treatments:
        content = parse_content(
            page.get("content", {}).get("rendered", ""), downloaded, route_slugs
        )
        image_url, image_alt = featured_media_url(page, media_by_id)
        featured = None
        if image_url:
            normalized = normalize_image_url(image_url)
            featured = downloaded.get(normalized)
            if featured:
                featured = {**featured, "alt": image_alt or featured["alt"]}
        if not featured:
            first_image = next(walk_images(content), None)
            if first_image:
                featured = {
                    key: first_image[key]
                    for key in ("src", "alt", "width", "height")
                }
        if not featured:
            featured = preserved_featured_images.get(page["slug"])
            if featured:
                preserved_featured_count += 1

        excerpt = plain_text(page.get("excerpt", {}).get("rendered", ""))
        if not excerpt:
            excerpt = plain_text(page.get("content", {}).get("rendered", ""))[:220]
        data["treatments"].append(
            {
                "slug": page["slug"],
                "title": html.unescape(page["title"]["rendered"]),
                "date": page.get("date", "")[:10],
                "excerpt": excerpt,
                "featuredImage": featured,
                "content": content,
                **source_seo_fields(page, downloaded),
            }
        )

    for page in pages:
        if page["slug"] not in PAGE_EXCLUSIONS:
            continue

        content = parse_content(
            page.get("content", {}).get("rendered", ""), downloaded, route_slugs
        )
        image_url, image_alt = featured_media_url(page, media_by_id)
        featured = None
        if image_url:
            normalized = normalize_image_url(image_url)
            featured = downloaded.get(normalized)
            if featured:
                featured = {**featured, "alt": image_alt or featured["alt"]}
        if not featured:
            first_image = next(walk_images(content), None)
            if first_image:
                featured = {
                    key: first_image[key]
                    for key in ("src", "alt", "width", "height")
                }

        excerpt = plain_text(page.get("excerpt", {}).get("rendered", ""))
        if not excerpt:
            excerpt = plain_text(page.get("content", {}).get("rendered", ""))[:220]
        data["sitePages"].append(
            {
                "slug": page["slug"],
                "title": html.unescape(page["title"]["rendered"]),
                "date": page.get("date", "")[:10],
                "excerpt": excerpt,
                "featuredImage": featured,
                "content": content,
                **source_seo_fields(page, downloaded),
            }
        )

    gallery_content = parse_content(
        gallery_page.get("content", {}).get("rendered", ""), downloaded, route_slugs
    )
    seen_gallery_images = set()
    for image in walk_images(gallery_content):
        if image["src"] in seen_gallery_images:
            continue
        seen_gallery_images.add(image["src"])
        data["galleryImages"].append(image)

    if (
        not data["posts"]
        or not data["treatments"]
        or not data["sitePages"]
        or not data["galleryImages"]
    ):
        raise RuntimeError("The WordPress import returned an empty content section")

    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"Imported {len(data['posts'])} posts, {len(data['treatments'])} treatment pages, "
        f"{len(data['sitePages'])} static pages, {len(data['galleryImages'])} gallery images, "
        f"and {len(downloaded)} local images; preserved {preserved_featured_count} "
        "existing featured images."
    )
    print(f"Content data: {DATA_FILE}")
    print(f"Image assets: {MEDIA_DIR}")


if __name__ == "__main__":
    main()
