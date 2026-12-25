"""Lab News: a weekly digest for people who work at the bench.

Each issue is one JSON file in lab-news/issues/. `python3 src/build.py` turns them into:

  /lab-news/                   archive (latest issue on top, subscribe box, past issues)
  /lab-news/<slug>/            the issue page Google indexes (BlogPosting)
  /lab-news/<slug>/email.html  email version to paste into a Kit broadcast
  /lab-news/feed.xml           RSS feed of published issues
and adds the archive and every published issue to the site's /sitemap.xml.

Rules (from the Lab News spec):
  - "draft": true builds a noindex page for review only. Drafts are never listed:
    not in the archive, feed, sitemap, search index or prev/next links.
  - Every story needs a source_url, or the build stops.
  - The build warns on em dashes and on descriptions over 155 characters.

Issue fields: issue, slug, date (YYYY-MM-DD), draft, title, description, highlights[],
editor_note[], news[] (tag, title, summary, take, source_name, source_url, image...),
bench_tip (title, body[], tool_name, tool_url), closing[],
email_subject and email_preview (optional; used for the Kit broadcast and the email's hidden preview text),
you_will_learn[] (3 to 5 learner outcomes), news[].try (one action for this week), terms[] ({term, meaning}).
Text fields accept **bold**, *italic* and [link text](https://...).
"""
import html, json, os, re
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ISSUES_DIR = os.path.join(ROOT, "lab-news", "issues")
SECTION = "/lab-news/"
NAME = "Lab News"
TAGLINE = ("One email a week for people who work at the bench: what changed in lab science and AI tools, "
           "what it means in practice, and one tip you can use straight away.")
AUTHOR_ROLE = "Biotechnology researcher, M.Sc. Biotechnology"
KIT_PLACEHOLDER = "KIT_FORM_ID"

e = html.escape


# ------------------------------------------------------------------ text helpers
def inline(s=""):
    """Escape, then allow **bold**, *italic* and [text](https://link)."""
    s = e(str(s), quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(^|[^*])\*([^*]+?)\*", r"\1<em>\2</em>", s)
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)",
               lambda m: f'<a href="{e(m.group(2))}" target="_blank" rel="noopener">{m.group(1)}</a>', s)
    return s

def paras(v):
    return v if isinstance(v, list) else ([v] if v else [])

def p(v, cls=""):
    c = f' class="{cls}"' if cls else ""
    return "\n".join(f"<p{c}>{inline(t)}</p>" for t in paras(v))

def plain(s=""):
    """Markup stripped, for meta tags, feeds and structured data."""
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", str(s))
    return s.replace("**", "").replace("*", "")

def fmt_date(iso):
    return date.fromisoformat(iso).strftime("%-d %b %Y")

def read_mins(i):
    words = len(json.dumps([i.get("editor_note"), i.get("news"), i.get("bench_tip"), i.get("closing")]).split())
    return max(2, round(words / 200))

def num(n):
    return f"{int(n):02d}"

def url_of(i):
    return f'{SECTION}{i["slug"]}/'

def host(u):
    return re.sub(r"^https?://(www\.)?", "", u).split("/")[0]


# ------------------------------------------------------------------ load + validate
def validate(i, f):
    errs = []
    for k in ("issue", "slug", "date", "title", "description", "news", "bench_tip"):
        if i.get(k) in (None, "", []):
            errs.append(f'missing "{k}"')
    if i.get("slug") and not re.fullmatch(r"[a-z0-9-]+", i["slug"]):
        errs.append("slug: use lowercase letters, numbers and hyphens only")
    if i.get("date") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", i["date"]):
        errs.append("date: use YYYY-MM-DD")
    for n, s in enumerate(i.get("news") or []):
        if not s.get("title"):
            errs.append(f"news[{n}] missing title")
        if not s.get("source_url"):
            errs.append(f"news[{n}] missing source_url (every story must link its source)")
    if errs:
        raise SystemExit(f"Lab News: {f}\n  - " + "\n  - ".join(errs))
    if len(i["description"]) > 155:
        print(f"  warning {f}: description is {len(i['description'])} characters; keep it to 155 so Google shows all of it")
    if "\u2014" in json.dumps(i, ensure_ascii=False):
        print(f"  warning {f}: contains an em dash; house style says no em dashes")

def load():
    """All issues (drafts included) and the published ones, newest first."""
    if not os.path.isdir(ISSUES_DIR):
        return [], []
    issues, slugs = [], set()
    for f in sorted(os.listdir(ISSUES_DIR)):
        if not f.endswith(".json"):
            continue
        with open(os.path.join(ISSUES_DIR, f), encoding="utf-8") as fh:
            i = json.load(fh)
        validate(i, f)
        if i["slug"] in slugs:
            raise SystemExit(f"Lab News: duplicate slug {i['slug']}")
        slugs.add(i["slug"])
        issues.append(i)
    published = sorted([i for i in issues if not i.get("draft")], key=lambda i: (i["date"], i["issue"]), reverse=True)
    return issues, published


# ------------------------------------------------------------------ shared parts
def subscribe(where, form_id):
    """Kit form once SITE['kit_form_id'] is set; until then a Netlify form named "lab-news"
    (sign-ups appear in Netlify > Forms and can be exported to Kit as CSV)."""
    rss = f'<a href="{SECTION}feed.xml">RSS feed</a>'
    field = (f'<label class="ln-sr" for="ln-email-{where}">Email address</label>'
             f'<input id="ln-email-{where}" type="email" name="email_address" placeholder="you@university.edu" required autocomplete="email">'
             '<button class="btn btn-primary" type="submit">Subscribe</button>')
    if form_id and form_id != KIT_PLACEHOLDER:
        form = (f'<form class="ln-form" action="https://app.kit.com/forms/{e(form_id)}/subscriptions" method="post">{field}'
                f'<p class="fine">Free. One email a week. Unsubscribe with one click. Prefer a reader? Use the {rss}.</p></form>')
    else:
        form = (f'<form class="ln-form" name="lab-news" method="POST" data-netlify="true" netlify-honeypot="company" action="/thanks" '
                f'data-ok="You are in. Lab News will reach your inbox every week.">'
                f'<input type="hidden" name="form-name" value="lab-news"><input type="hidden" name="source" value="{where}">'
                f'<p class="hp"><label>Company <input name="company" tabindex="-1" autocomplete="off"></label></p>{field}'
                f'<p class="form-status fine" role="status" aria-live="polite"></p>'
                f'<p class="fine">Free. One email a week. Unsubscribe any time. Prefer a reader? Use the {rss}.</p></form>')
    return f'''<section class="ln-subscribe" id="subscribe" aria-labelledby="sub-{where}">
<div><h2 id="sub-{where}">Get Lab News in your inbox</h2>
<p>{e(TAGLINE)}</p></div>
{form}</section>'''

def byline(prefix, extra=""):
    return (f'<p class="byline"><img class="avatar" src="/assets/img/suryaprakash-tripathy-96.webp" alt="" width="40" height="40">'
            f'<span>{prefix} <a href="/about">Suryaprakash Tripathy</a>, {e(AUTHOR_ROLE)}{extra}</span></p>')

def img_size(src):
    """Width and height of a local PNG or WebP under the repo, so the browser reserves space."""
    import struct
    path = os.path.join(ROOT, src.lstrip("/"))
    try:
        b = open(path, "rb").read(64)
    except OSError:
        return None
    if b[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", b[16:24])
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP":
        if b[12:16] == b"VP8X":
            return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
        if b[12:16] == b"VP8 ":
            w, h = struct.unpack("<HH", b[26:30]); return w & 0x3FFF, h & 0x3FFF
        if b[12:16] == b"VP8L":
            v = int.from_bytes(b[21:25], "little"); return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
    return None

def figure(src, alt, cap, cls="ln-fig", eager=False):
    if not src:
        return ""
    fc = f"<figcaption>{inline(cap)}</figcaption>" if cap else ""
    wh = img_size(src) if not src.startswith("http") else None
    dims = f' width="{wh[0]}" height="{wh[1]}"' if wh else ""
    load = ' fetchpriority="high"' if eager else ' loading="lazy"'
    return f'<figure class="{cls}"><img src="{e(src)}" alt="{e(alt or "")}"{load} decoding="async"{dims}>{fc}</figure>'


# ------------------------------------------------------------------ issue page
def issue_body(i, prev, nxt, crumbs_html, form_id):
    hero = i.get("hero") or {}
    stats = "".join(f'<div class="ln-stat"><span class="ln-stat-v">{e(str(h["value"]))}</span><span class="ln-stat-l">{inline(h["label"])}</span></div>'
                    for h in i.get("highlights") or [])
    stories = "".join(f'''<article class="ln-card" id="story-{n}">
<div class="ln-card-meta"><span class="tag">{e(s.get("tag") or "Update")}</span><span class="ln-n num">{num(n)}</span></div>
<h3>{inline(s["title"])}</h3>
{figure(s.get("image"), s.get("image_alt"), s.get("image_caption"))}
{p(s.get("summary"))}
{f'<aside class="ln-take"><span class="ln-take-label">Why it matters at the bench</span>{p(s["take"])}</aside>' if s.get("take") else ""}
{f'<aside class="ln-try"><span class="ln-try-label">Try this week</span><p>{inline(s["try"])}</p></aside>' if s.get("try") else ""}
<p class="ln-source">Source: <a href="{e(s["source_url"])}" target="_blank" rel="noopener">{e(s.get("source_name") or host(s["source_url"]))}</a></p>
</article>''' for n, s in enumerate(i["news"], 1))
    t = i["bench_tip"]
    tool = (f'<a class="btn btn-primary" href="{e(t["tool_url"])}" target="_blank" rel="noopener" data-ev="open_tool" data-label="labnews-{i["slug"]}">'
            f'{e(t.get("tool_name") or "Try it in BenchMate")}</a>') if t.get("tool_url") else ""
    pager = ""
    if prev or nxt:
        a = lambda x, lab, cls="": f'<a class="{cls}" href="{url_of(x)}"><span>{lab}</span>{e(plain(x["title"]))}</a>' if x else "<span></span>"
        pager = f'<nav class="ln-pager" aria-label="More issues">{a(prev, "Previous issue")}{a(nxt, "Next issue", "ln-next")}</nav>'
    draft = '<p class="ln-draft" role="note">Draft for review. This page is hidden from search and not listed anywhere yet.</p>' if i.get("draft") else ""
    crumbs = [("Home", "/"), (NAME, SECTION), (f'Issue {num(i["issue"])}', url_of(i))]
    return f'''<article class="ln-issue">
<header class="page-hero ln-hero"><div class="wrap ln-col">{crumbs_html(crumbs)}{draft}
<span class="kicker">{NAME}, issue {num(i["issue"])}, <time datetime="{i["date"]}">{fmt_date(i["date"])}</time></span>
<h1>{inline(i["title"])}</h1>
<p class="lead">{inline(i["description"])}</p>
{byline("By", f". {read_mins(i)} min read")}
{figure(hero.get("image"), hero.get("image_alt"), hero.get("image_caption"), "ln-fig ln-fig-hero", eager=True)}
</div></header>
<div class="wrap ln-col">
{f'<div class="ln-stats">{stats}</div>' if stats else ""}
{f'<section class="ln-learn"><h2 class="ln-learn-h">In this issue you will learn</h2><ul>{"".join(f"<li>{inline(x)}</li>" for x in i["you_will_learn"])}</ul></section>' if i.get("you_will_learn") else ""}
{f'<section class="ln-note"><h2 class="ln-h2">This week</h2>{p(i["editor_note"])}</section>' if i.get("editor_note") else ""}
<section class="ln-stories" aria-labelledby="what-changed"><h2 class="ln-h2" id="what-changed">What changed</h2>{stories}</section>
{f'<section class="ln-terms" aria-labelledby="terms-h"><h2 class="ln-h2" id="terms-h">Words of the week, in plain English</h2><dl>{"".join(f"<dt>{e(x['term'])}</dt><dd>{inline(x['meaning'])}</dd>" for x in i["terms"])}</dl></section>' if i.get("terms") else ""}
<section class="ln-tip" aria-labelledby="tip-h"><span class="kicker">Bench tip of the week</span>
<h2 id="tip-h">{inline(t["title"])}</h2>{p(t.get("body"))}{figure(t.get("image"), t.get("image_alt"), t.get("image_caption"), "ln-fig ln-fig-tip")}{tool}</section>
{f'<section class="ln-close">{p(i["closing"])}<p class="ln-sign">Suryaprakash</p></section>' if i.get("closing") else ""}
{subscribe("issue", form_id)}
{pager}
<p class="ln-all"><a href="{SECTION}">All issues of {NAME}</a></p>
</div></article>''', crumbs

def issue_ld(i, U):
    img = (i.get("hero") or {}).get("image") or "/assets/img/og-default.jpg"
    d = {"@type": "BlogPosting", "@id": U + url_of(i) + "#post", "headline": plain(i["title"]), "description": i["description"],
         "datePublished": i["date"], "dateModified": i.get("updated") or i["date"], "mainEntityOfPage": U + url_of(i),
         "author": {"@id": U + "/about#person"}, "publisher": {"@id": U + "/#org"},
         "isPartOf": {"@type": "Blog", "@id": U + SECTION + "#blog", "name": NAME, "url": U + SECTION},
         "image": img if img.startswith("http") else U + img,
         "keywords": ", ".join(sorted({s.get("tag") or "Update" for s in i["news"]}))}
    return d


# ------------------------------------------------------------------ archive
def arc_card(i, latest=False):
    tags = "".join(f'<span class="tag">{e(s.get("tag") or "Update")}</span>' for s in i["news"])
    h = "h2" if latest else "h3"
    return f'''<a class="ln-arc{" ln-arc-latest" if latest else ""}" href="{url_of(i)}">
<span class="kicker">{"Latest: " if latest else ""}Issue {num(i["issue"])}, {fmt_date(i["date"])}</span>
<{h}>{e(plain(i["title"]))}</{h}><p>{e(i["description"])}</p><span class="ln-tags">{tags}</span></a>'''

def archive_body(published, crumbs_html, form_id, film=""):
    latest, rest = (published[0], published[1:]) if published else (None, [])
    crumbs = [("Home", "/"), (NAME, SECTION)]
    first = arc_card(latest, True) if latest else '<p class="ln-empty">Issue 01 is on its way. Subscribe below and it lands in your inbox the day it comes out.</p>'
    past = f'<section class="ln-list"><h2 class="ln-h2">Past issues</h2>{"".join(arc_card(x) for x in rest)}</section>' if rest else ""
    return f'''{film}
<section class="page-hero ln-hero hero-tools"><div class="wrap ln-col">
<span class="kicker">Weekly and free</span>
<h2 class="h1ish">{NAME}</h2>
<p class="lead">{e(TAGLINE)}</p>
{byline("Written by")}
</div></section>
<div class="wrap ln-col">{first}
{subscribe("archive", form_id)}
{past}</div>''', crumbs

def archive_ld(published, U):
    return {"@type": "Blog", "@id": U + SECTION + "#blog", "name": NAME, "url": U + SECTION, "description": TAGLINE,
            "author": {"@id": U + "/about#person"}, "publisher": {"@id": U + "/#org"}, "inLanguage": "en",
            "blogPost": [{"@type": "BlogPosting", "headline": plain(i["title"]), "url": U + url_of(i), "datePublished": i["date"]} for i in published]}


# ------------------------------------------------------------------ email (paste into Kit)
def email_html(i, U):
    """Email version for the Kit broadcast. Text-led, one image, learner-first:
    what you will learn, a "Try this week" step per story, plain-language terms."""
    c = {"ink": "#0e1829", "muted": "#5d6c83", "line": "#e1e6ee", "accent": "#087a69", "blue": "#1f5fc4",
         "bg": "#f4f6fa", "soft": "#eef8f6", "softline": "#cfe9e4", "blue_soft": "#eef3fc", "amber_soft": "#fbf6ec", "amber_line": "#efe0bf", "amber": "#8a5a00"}
    serif = "Georgia,'Times New Roman',serif"
    IMG = lambda src, alt: (f'<img src="{src if src.startswith("http") else U + src}" alt="{e(alt or "")}" width="536" '
                            f'style="display:block;width:100%;max-width:536px;height:auto;border-radius:8px;border:1px solid {c["line"]};margin:0 0 16px">') if src else ""
    P = lambda v, size=16: "".join(f'<p style="margin:0 0 14px;font-size:{size}px;line-height:1.6;color:{c["ink"]}">{inline(t)}</p>' for t in paras(v))
    label = lambda txt, col: f'<p style="margin:0 0 6px;font-size:13px;font-weight:700;color:{col}">{txt}</p>'
    web = U + url_of(i)

    learn = i.get("you_will_learn") or [plain(s["title"]) for s in i["news"]]
    learn_box = (f'<tr><td style="padding:18px 20px;background:{c["soft"]};border:1px solid {c["softline"]};border-radius:10px">'
                 + label("In this issue you will learn", c["accent"])
                 + '<ul style="margin:0;padding:0 0 0 20px">'
                 + "".join(f'<li style="margin:0 0 6px;font-size:15px;line-height:1.5;color:{c["ink"]}">{inline(x)}</li>' for x in learn)
                 + f'</ul><p style="margin:10px 0 0;font-size:13px;color:{c["muted"]}">About {read_mins(i)} minutes to read. Each story ends with one thing you can try this week.</p></td></tr>'
                 '<tr><td style="height:8px;font-size:0;line-height:0">&nbsp;</td></tr>')

    stories = "".join(f'''
<tr><td style="padding:24px 0 22px;border-top:1px solid {c["line"]}">
<p style="margin:0 0 6px;font-size:13px;color:{c["accent"]};font-weight:700">{num(n)} · {e(s.get("tag") or "Update")}</p>
<h2 style="margin:0 0 10px;font-family:{serif};font-weight:600;font-size:21px;line-height:1.3;color:{c["ink"]}">{inline(s["title"])}</h2>
{P(s.get("summary"))}
{f'<div style="border-left:3px solid {c["blue"]};background:{c["blue_soft"]};padding:12px 14px;margin:0 0 12px;border-radius:0 8px 8px 0">{label("Why it matters at the bench", c["blue"])}{P(s["take"], 15)}</div>' if s.get("take") else ""}
{f'<div style="border:1px dashed {c["accent"]};padding:10px 14px;margin:0 0 12px;border-radius:8px">{label("Try this week", c["accent"])}<p style="margin:0;font-size:15px;line-height:1.55;color:{c["ink"]}">{inline(s["try"])}</p></div>' if s.get("try") else ""}
<p style="margin:0;font-size:14px;color:{c["muted"]}">Source: <a href="{e(s["source_url"])}" style="color:{c["accent"]}">{e(s.get("source_name") or host(s["source_url"]))}</a></p>
</td></tr>''' for n, s in enumerate(i["news"], 1))

    terms = i.get("terms") or []
    terms_box = (f'<tr><td style="padding:20px;background:{c["amber_soft"]};border:1px solid {c["amber_line"]};border-radius:10px">'
                 + label("Words of the week, in plain English", c["amber"])
                 + "".join(f'<p style="margin:0 0 8px;font-size:15px;line-height:1.55;color:{c["ink"]}"><strong>{e(x["term"])}:</strong> {inline(x["meaning"])}</p>' for x in terms)
                 + '</td></tr><tr><td style="height:16px;font-size:0;line-height:0">&nbsp;</td></tr>') if terms else ""

    t = i["bench_tip"]
    btn = (f'<a href="{e(t["tool_url"])}" style="display:inline-block;background:{c["accent"]};color:#ffffff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600;font-size:15px">'
           f'{e(t.get("tool_name") or "Try it in BenchMate")}</a>') if t.get("tool_url") else ""
    out = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><link rel="canonical" href="{web}"><title>{e(plain(i.get("email_subject") or i["title"]))}</title></head>
<body style="margin:0;background:{c["bg"]};font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{e(i.get("email_preview") or i["description"])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{c["bg"]}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;padding:32px">
<tr><td>
<p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:{c["ink"]}">Hi, Suryaprakash here. This is this week's Lab News, which you signed up for on nexagenlabs.com. Hit reply any time: I read every reply.</p>
<p style="margin:0 0 8px;font-size:13px;color:{c["muted"]}">{NAME} · Issue {num(i["issue"])} · {fmt_date(i["date"])}</p>
<h1 style="margin:0 0 16px;font-family:{serif};font-weight:600;font-size:28px;line-height:1.2;color:{c["ink"]}">{inline(i["title"])}</h1>
</td></tr>
{learn_box}
<tr><td style="padding-top:12px">
{IMG((i.get("hero") or {}).get("image"), (i.get("hero") or {}).get("image_alt"))}{P(i.get("editor_note"))}
<p style="margin:0 0 8px;font-size:14px"><a href="{web}" style="color:{c["accent"]}">Read this issue on the web, with all the images</a></p>
</td></tr>
{stories}
{terms_box}
<tr><td style="padding:22px;background:{c["soft"]};border:1px solid {c["softline"]};border-radius:10px">
{label("Bench tip of the week", c["accent"])}
<h2 style="margin:0 0 10px;font-family:{serif};font-weight:600;font-size:21px;line-height:1.3;color:{c["ink"]}">{inline(t["title"])}</h2>
{P(t.get("body"))}{btn}
</td></tr>
<tr><td style="padding-top:22px">{P(i.get("closing"))}<p style="margin:0;font-family:{serif};font-style:italic;font-size:18px;color:{c["ink"]}">Suryaprakash</p>
<p style="margin:18px 0 0;font-size:14px;line-height:1.55;color:{c["ink"]}">Keep learning, free: <a href="{U}/certification" style="color:{c["accent"]}">earn a free certificate</a> by practising lab calculations and short quizzes on nexagenlabs.com.</p>
<p style="margin:18px 0 0;font-size:13px;color:{c["muted"]}">Suryaprakash Tripathy, {e(AUTHOR_ROLE)}. <a href="{U}{SECTION}" style="color:{c["muted"]}">All issues</a></p>
<p style="margin:10px 0 0;font-size:13px;line-height:1.5;color:{c["muted"]}">You get this because you signed up for Lab News on nexagenlabs.com. To keep it in your main inbox, add news@nexagenlabs.com to your contacts. In Gmail, if it landed in Promotions, drag it to Primary and click Yes when asked.</p></td></tr>
</table></td></tr></table></body></html>
'''
    # links written inside text (from inline()) get the brand colour too
    # tag links back to the site so the site knows the reader already subscribes (hides the invitation card)
    out = re.sub(r'href="(' + re.escape(U) + r'[^"#?]*)(#[^"]*)?"', lambda m: f'href="{m.group(1)}?ref=lab-news-email{m.group(2) or ""}"', out)
    return out.replace('target="_blank" rel="noopener">', f'target="_blank" rel="noopener" style="color:{c["accent"]}">')


# ------------------------------------------------------------------ feed
def feed_xml(published, U):
    def rfc(d):
        return date.fromisoformat(d).strftime("%a, %d %b %Y") + " 06:00:00 +0000"
    items = "".join(f'''
<item><title>{e(plain(i["title"]))}</title><link>{U}{url_of(i)}</link><guid isPermaLink="true">{U}{url_of(i)}</guid><pubDate>{rfc(i["date"])}</pubDate><description>{e(i["description"])}</description></item>''' for i in published)
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>{NAME} by NexagenLabs</title><link>{U}{SECTION}</link><description>{e(TAGLINE)}</description><language>en</language>
<atom:link href="{U}{SECTION}feed.xml" rel="self" type="application/rss+xml"/>{items}
</channel></rss>
'''


# ------------------------------------------------------------------ build
def build(page, write, ld, crumbs_ld, crumbs_html, ORG, PERSON, U, form_id, film=""):
    """Called from build.py. Returns the published issues (for search and llms.txt)."""
    issues, published = load()
    rss = f'<link rel="alternate" type="application/rss+xml" title="{NAME}" href="{SECTION}feed.xml">'
    for i in issues:
        k = published.index(i) if i in published else -1
        prev = published[k + 1] if 0 <= k < len(published) - 1 else None   # older
        nxt = published[k - 1] if k > 0 else None                          # newer
        body, crumbs = issue_body(i, prev, nxt, crumbs_html, form_id)
        page(url_of(i), f'{plain(i["title"])} | {NAME} #{num(i["issue"])}', i["description"], body,
             schema=ld(ORG, PERSON, issue_ld(i, U), crumbs_ld(crumbs)) + rss, og_type="article",
             og_image=(lambda h: (h if h.startswith("http") else U + h) if h else None)((i.get("hero") or {}).get("image")), active=SECTION, priority="0.7",
             noindex=bool(i.get("draft")), lastmod=i.get("updated") or i["date"])
        write(url_of(i) + "email.html", email_html(i, U))
        print(f'  Lab News {"draft    " if i.get("draft") else "published"} {url_of(i)}')
    body, crumbs = archive_body(published, crumbs_html, form_id, film)
    page(SECTION, f"{NAME}: weekly lab science and AI tools digest | NexagenLabs",
         "A free weekly digest for bench scientists: what changed in lab science and AI tools, why it matters at the bench, and one practical tip.",
         body, schema=ld(ORG, PERSON, archive_ld(published, U), crumbs_ld(crumbs)) + rss, active=SECTION, priority="0.8",
         lastmod=published[0]["date"] if published else None)
    write(SECTION + "feed.xml", feed_xml(published, U))
    welcome_body = f'''<section class="page-hero ln-hero"><div class="wrap ln-col">{crumbs_html([("Home", "/"), (NAME, SECTION), ("Confirm", SECTION + "welcome/")])}
<span class="kicker">One more step</span>
<h1>Check your inbox to confirm</h1>
<p class="lead">I have just sent you an email with the subject <strong>One click to confirm your Lab News subscription</strong>. Click the button in it, and Lab News will reach you every Monday.</p>
</div></section>
<div class="wrap ln-col"><div class="ln-card">
<h3>Not there in two minutes?</h3>
<p>Look in Spam or Promotions, and move the email to your inbox so the next issues land there too. If it is still missing, the address may have had a typo: <a href="{SECTION}#subscribe">sign up again</a>.</p>
</div>
<p class="ln-all">While you wait: <a href="{url_of(published[0]) if published else SECTION}">read the latest issue</a>.</p></div>'''
    page(SECTION + "welcome/", f"Confirm your subscription | {NAME}", "Check your inbox to confirm your Lab News subscription.",
         welcome_body, active=SECTION, noindex=True)
    if not form_id or form_id == KIT_PLACEHOLDER:
        print("  note: Lab News sign-ups go to Netlify Forms until SITE['kit_form_id'] is set in src/data.py")
    return published
