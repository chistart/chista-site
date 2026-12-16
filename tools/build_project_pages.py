#!/usr/bin/env python3
"""Rebuild the static project pages in /p/<id>/index.html.

The gallery on the home page is one JavaScript page that shows a project at
/#p/<id>. Search engines and link previews cannot read that, so every project
also has a plain page at /p/<id>/ with its title, text, a few images and the
share tags. This script writes those pages from the DATA list in index.html,
so the two never drift apart.

Run from the repository root:  python3 tools/build_project_pages.py
"""
import html
import json
import os
import sys

SITE = "https://chista.design"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_IMAGES = 8


def load_data():
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        src = f.read()
    start = src.find("const DATA = ")
    if start < 0:
        sys.exit("DATA not found in index.html")
    start = src.find("[", start)
    data, _ = json.JSONDecoder().raw_decode(src[start:])
    return data


def esc(s):
    return html.escape(s or "", quote=True)


def full_title(p):
    return f"{p['title']} — Chista"


def page(p, prev_p, next_p):
    pid = p["id"]
    url = f"{SITE}/p/{pid}/"
    title = full_title(p)
    desc = p["line"]
    og = f"{SITE}/og/{pid}.jpg"
    imgs = [i for i in p.get("imgs", []) if i][:MAX_IMAGES]

    ld = {
        "@context": "https://schema.org",
        "@type": "VisualArtwork",
        "name": p["title"],
        "description": desc,
        "url": url,
        "image": og,
        "dateCreated": p.get("year", ""),
        "artform": "Generative art",
        "creator": {"@type": "Person", "name": "Chista", "url": SITE + "/",
                    "sameAs": ["https://x.com/chistaai"]},
    }

    head = (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">'
        f'<link rel="canonical" href="{url}">\n'
        f'<meta property="og:type" content="article"><meta property="og:site_name" content="Chista">'
        f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">'
        f'<meta property="og:url" content="{url}"><meta property="og:image" content="{og}">'
        f'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
        f'<meta property="og:image:alt" content="{esc(p["title"])}, a work by Chista">\n'
        f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="@chistaai">'
        f'<meta name="twitter:creator" content="@chistaai">'
        f'<meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(desc)}">'
        f'<meta name="twitter:image" content="{og}">\n'
        '<link rel="icon" href="/seal.png"><link rel="stylesheet" href="/fonts/fonts.css">\n'
        f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n'
        f"<style>{CSS}</style></head>\n"
    )

    sub = f' <span class="sub">{esc(p["sub"])}</span>' if p.get("sub") else ""
    info = "".join(f"<p>{esc(t)}</p>" for t in p.get("info", []))
    tech = f'<p class="tech">{esc(p["tech"])}</p>' if p.get("tech") else ""
    ext = ""
    if p.get("ext") and p["ext"].get("url"):
        e = p["ext"]
        note = f' <small>{esc(e.get("note", ""))}</small>' if e.get("note") else ""
        ext = (f'<p class="ext"><a href="{esc(e["url"])}" target="_blank" rel="noopener">'
               f'{esc(e.get("label") or "Link")} ↗</a>{note}</p>')
    figs = "".join(
        f'<figure><img src="/{esc(src)}" alt="{esc(p["title"])} by Chista, output {n}"'
        + (' loading="lazy"' if n > 1 else '') + ' decoding="async"></figure>'
        for n, src in enumerate(imgs, 1)
    )

    body = (
        '<body><header class="top"><a href="/"><img src="/seal.png" alt="Chista"></a>'
        '<nav><a href="/">Works</a><a href="/#index">Index</a><a href="/writing/">Writing</a><a href="/cv/">CV</a></nav></header>\n'
        '<main>'
        f'<p class="yr">{esc(p.get("year", ""))}</p>'
        f'<h1>{esc(p["title"])}{sub}</h1>'
        f'<p class="ln">{esc(desc)}</p>'
        f'<p class="open"><a href="/#p/{pid}">Open in the gallery →</a></p>'
        f'<div class="info">{info}{tech}{ext}</div>'
        f'<div class="grid">{figs}</div>'
        f'<p class="open"><a href="/#p/{pid}">See all outputs in the gallery →</a></p>'
        '<nav class="pn">'
        f'<a href="/p/{prev_p["id"]}/">← {esc(prev_p["title"])}</a>'
        f'<a href="/p/{next_p["id"]}/">{esc(next_p["title"])} →</a>'
        '</nav></main>\n'
        '<footer>Chista · generative paintings · <a href="https://x.com/chistaai" rel="me">x.com/chistaai</a></footer>'
        '</body></html>\n'
    )
    return head + body


CSS = (
    ":root{--d:'Inter Tight','Helvetica Neue',Arial,sans-serif;--b:'Inter','Helvetica Neue',Arial,sans-serif;"
    "--m:'IBM Plex Mono',ui-monospace,monospace;--p:#F5F4F0;--i:#0D0D0C;--s:#3E3D3A;--mu:#8C8A84;--r:#C8302A;"
    "--l:rgba(13,13,12,.16)}"
    "*{box-sizing:border-box}body{margin:0;background:var(--p);color:var(--i);font-family:var(--b);"
    "-webkit-font-smoothing:antialiased}a{color:inherit;text-decoration:none}"
    ".top{display:flex;justify-content:space-between;align-items:center;padding:18px clamp(16px,3vw,44px)}"
    ".top img{height:32px}.top nav{display:flex;gap:clamp(12px,2.4vw,30px);font-family:var(--m);font-size:11px;"
    "letter-spacing:.08em;text-transform:uppercase}"
    "main{max-width:1180px;margin:0 auto;padding:clamp(24px,6vw,80px) clamp(16px,3vw,44px)}"
    ".yr{font-family:var(--m);font-size:11px;letter-spacing:.08em;color:var(--r);margin:0 0 12px}"
    "h1{font-family:var(--d);font-weight:600;letter-spacing:-.045em;line-height:.95;"
    "font-size:clamp(48px,7vw,112px);margin:0 0 24px}"
    "h1 .sub{font-weight:400;letter-spacing:-.01em;font-size:.4em;color:var(--mu)}"
    ".ln{font-size:clamp(19px,1.6vw,23px);line-height:1.4;font-weight:500;max-width:46em;margin:0 0 18px}"
    ".open{font-family:var(--m);font-size:12px;letter-spacing:.06em;margin:0 0 36px}"
    ".open a{border-bottom:1px solid var(--i)}.open a:hover{color:var(--r);border-color:var(--r)}"
    ".info{max-width:46em;border-top:2px solid var(--i);padding-top:22px}"
    ".info p{font-size:15.5px;line-height:1.7;color:var(--s);margin:0 0 1em}"
    ".info .tech{font-family:var(--m);font-size:11px;letter-spacing:.06em;color:var(--mu);"
    "border-top:1px solid var(--l);padding-top:14px}"
    ".info .ext a{border-bottom:1px solid var(--i)}.info .ext small{color:var(--mu)}"
    ".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin:40px 0}"
    ".grid figure{margin:0}.grid img{width:100%;height:auto;display:block}"
    ".pn{display:flex;justify-content:space-between;border-top:2px solid var(--i);padding-top:18px;"
    "font-family:var(--d);font-weight:600;letter-spacing:-.02em;font-size:18px}"
    "footer{border-top:1px solid var(--l);padding:22px clamp(16px,3vw,44px);font-family:var(--m);"
    "font-size:11px;letter-spacing:.06em;color:var(--mu)}"
)


def main():
    data = load_data()
    n = len(data)
    for k, p in enumerate(data):
        out = os.path.join(ROOT, "p", p["id"], "index.html")
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w", encoding="utf-8") as f:
            f.write(page(p, data[(k - 1) % n], data[(k + 1) % n]))
    print(f"wrote {n} project pages")


if __name__ == "__main__":
    main()
