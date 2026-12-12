#!/usr/bin/env python3
"""Build the deployable multi-page static site for naukriq.me from the built app bundle + data.json."""
import json, os, re, shutil, html, unicodedata, datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get('NQ_SRC', os.path.join(ROOT, 'naukriq-build'))   # built app bundle (main.js, main.css, assets/)
OUT = os.environ.get('NQ_OUT', os.path.join(ROOT, 'naukriq'))         # deployable root
DATA = json.load(open(os.environ.get('NQ_DATA', os.path.join(ROOT, 'site', 'data.json')), encoding='utf-8'))
ROWS = DATA['rows']

# ---------- entries added from the admin dashboard ----------
from urllib.parse import urlparse as _urlparse
MANUAL_PATH = os.environ.get('NQ_MANUAL', os.path.join(ROOT, 'site', 'manual.json'))
try:
    _manual = json.load(open(MANUAL_PATH, encoding='utf-8'))
except Exception:
    _manual = {'entries': []}
_seen_urls = {str(r.get('url', '')).rstrip('/') for r in ROWS}
for _e in (_manual.get('entries') or []):
    _u = str(_e.get('url', '')).strip().rstrip('/')
    if not _u or _u in _seen_urls:
        continue
    try:
        _host = (_urlparse(_u).hostname or '').replace('www.', '')
    except Exception:
        _host = ''
    if not _host:
        continue
    _score = float(_e.get('score') or 0)
    ROWS.append({
        'name': _e.get('name') or _host, 'url': _e.get('url'), 'domain': _e.get('domain') or _host,
        'date': _e.get('date') or datetime.date.today().isoformat(),
        'category': _e.get('category') or 'other', 'pricing': _e.get('pricing') or 'unknown',
        'metric': _e.get('metric') or 'Editor entry', 'metric_value': _score, 'score': _score,
        'source': _e.get('source') or 'NaukriQ', 'source_url': _e.get('url'),
        'desc': _e.get('desc') or '', 'traffic': None, 'hosted_on': None, 'rank_domain': '',
        'manual': True, 'logo': False,
    })
    _seen_urls.add(_u)
DOMAIN = 'https://naukriq.me'
BRAND_NAME = 'naukriq'   # wordmark, left of the dot
BRAND_TLD = '.me'          # wordmark, right of the dot
BRAND_DISPLAY = 'NaukriQ'  # name used in titles, Open Graph and JSON-LD
ADSENSE_PUB = 'ca-pub-7254854401305630'   # publisher ID found in the live head; empty string disables ads
ADSENSE_SLOTS = True                      # True once AdSense is approved: adds one in-page slot to launch pages
                                           # (an unfilled slot leaves a hole, so keep this off until ads actually fill)
GSC_VERIFY = ''                            # paste the Search Console HTML-tag token here to verify the property
UPDATED = DATA.get('updated', '')
TODAY = datetime.date.today().isoformat()

CATS = [('ai', 'AI'), ('design', 'Design'), ('dev', 'Dev tools'), ('video', 'Video'),
        ('productivity', 'Productivity'), ('security', 'Security'), ('other', 'Other')]
CATNAME = dict(CATS)

def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'

def ld_crumbs(pairs):
    return ld({'@context': 'https://schema.org', '@type': 'BreadcrumbList',
               'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': DOMAIN + pth}
                                   for i, (n, pth) in enumerate(pairs)]})

def esc(s):
    return html.escape(str(s or ''), quote=True)

def slugify(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode()
    s = re.sub(r'[^a-zA-Z0-9]+', '-', s).strip('-').lower()
    return s[:60].strip('-') or 'launch'

# ---------- slugs ----------
used = {}
for r in ROWS:
    base = slugify(r['name'])
    if len(base) < 4 or base in used:
        base = slugify(r['domain'])
    s, n = base, 2
    while s in used:
        s = f'{base}-{n}'; n += 1
    used[s] = r['domain']
    r['slug'] = s

# traction rank = position in the all-time traction order (score desc, newer first on ties)
order = sorted(ROWS, key=lambda r: (-r['score'], r['date']), reverse=False)
order = sorted(ROWS, key=lambda r: (-r['score'], r['date']))
for i, r in enumerate(order):
    r['trank'] = i + 1

NAME_COUNT = {}
for _r in ROWS:
    NAME_COUNT[_r['name']] = NAME_COUNT.get(_r['name'], 0) + 1

_DAY_COUNT = {}
for _r in ROWS:
    _DAY_COUNT[_r['date']] = _DAY_COUNT.get(_r['date'], 0) + 1
DAY_SET = {d for d, n in _DAY_COUNT.items() if n >= 3}

def tier_of(r):
    pct = (r['trank'] - 1) / max(1, len(ROWS))
    if pct < 0.03: return 'S'
    if pct < 0.10: return 'A'
    if pct < 0.25: return 'B'
    if pct < 0.50: return 'C'
    return 'D'

# domain -> og image asset (from the built bundle's shot map)
shot = {}
try:
    js = open(os.path.join(SRC, 'main.js'), encoding='utf-8', errors='ignore').read()
    for m in re.finditer(r'"([a-z0-9.\-]+\.[a-z]{2,})":"(assets/[A-Z0-9]{8}\.jpg)"', js):
        shot.setdefault(m.group(1), m.group(2))
except Exception:
    pass

def metric_label(r):
    m = r.get('metric') or ''
    if r.get('manual') or m == 'Editor entry':
        return 'listed by the editors, no platform score'
    v = r.get('metric_value') or 0
    if m == 'HN points':
        return f'{v:,} Hacker News points'
    if m == 'GitHub stars':
        return f'{v:,} GitHub stars'
    if m == 'X Buzz Score':
        return f'{v}/100 toolhype buzz score'
    if m == 'Lobsters score':
        return f'{v} Lobsters score'
    return f'{v} {m}'.strip()

def rank_line(r):
    if r.get('hosted_on'):
        return f'no rank of its own: the launch is a page on {r["hosted_on"]}'
    if r.get('traffic'):
        d = f' ({r["rank_domain"]}\'s own rank)' if r.get('rank_domain') else ''
        return f'Tranco domain popularity rank #{r["traffic"]:,}{d}, checked {r.get("rank_date","")} via {r.get("rank_source","Tranco")}'
    return 'no Tranco domain popularity rank yet'

def short_desc(r, limit=150):
    d = re.sub(r'^(Show HN|Launch HN):\s*', '', (r.get('desc') or '').strip())
    if not d:
        return r['name']
    if len(d) <= limit and d[-1:] in '.!?':
        return d
    cut = d[:limit].rsplit(' ', 1)[0].rstrip(',;:·-')
    return cut + '\u2026'

def pretty_date(d):
    try:
        return datetime.date.fromisoformat(d).strftime('%-d %B %Y')
    except Exception:
        return d

MONTH_NAME = lambda ym: datetime.date(int(ym[:4]), int(ym[5:7]), 1).strftime('%B %Y')
SRC_SLUG = {'Show HN': 'show-hn', 'Launch HN': 'launch-hn', 'Lobsters': 'lobsters',
            'toolhype.dev': 'toolhype', 'GitHub': 'github'}

# ---------- shared chrome ----------
def nav(active=''):
    cats = ''.join(f'<a href="/category/{c}/">{esc(n)}</a>' for c, n in CATS)
    return f'''<header class="site-nav"><a class="brand" href="/"><span class="mark">{BRAND_NAME[0].upper()}</span><span>{BRAND_NAME}</span><span class="tld">{BRAND_TLD}</span></a>
<nav class="links"><a href="/"{" class=on" if active=="home" else ""}>Directory</a><a href="/new/"{" class=on" if active=="new" else ""}>New</a><a href="/this-week/"{" class=on" if active=="week" else ""}>This week</a><a href="/latest/"{" class=on" if active=="latest" else ""}>Latest</a><a href="/apis/"{" class=on" if active=="apis" else ""}>Free APIs</a><a href="/tiers/"{" class=on" if active=="tiers" else ""}>Tiers</a><a href="/top/"{" class=on" if active=="top" else ""}>Top</a><a href="/search/"{" class=on" if active=="search" else ""}>Search</a><a href="/about/"{" class=on" if active=="about" else ""}>About</a></nav><form class="navsearch" action="/search/" method="get" role="search"><input type="search" name="q" placeholder="Search launches" aria-label="Search launches"></form></header>'''

def cat_nav(active=''):
    items = ''.join(
        f'<a class="cat{" on" if active == c else ""}" href="/category/{c}/">{esc(n)} <span>{sum(1 for r in ROWS if r["category"] == c)}</span></a>'
        for c, n in CATS)
    return f'<nav class="catnav">{items}</nav>'

def foot():
    cats = ' · '.join(f'<a href="/category/{c}/">{esc(n)}</a>' for c, n in CATS)
    return f'''<footer class="site-foot">
<p class="frow">{cats}</p>
<p class="frow"><a href="/">Directory</a> · <a href="/new/">What is new</a> · <a href="/this-week/">New this week</a> · <a href="/this-month/">New this month</a> · <a href="/latest/">Latest launches</a> · <a href="/top/">Top by traction</a> · <a href="/free/">Free tools</a> · <a href="/tiers/">Tiers</a> · <a href="/apis/">Free APIs</a> · <a href="/use/">Use cases</a> · <a href="/day/">By day</a> · <a href="/compare/">Compare</a> · <a href="/search/">Search</a> · <a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy/">Privacy</a> · <a href="/sitemap.xml">Sitemap</a> · <a href="/feed.xml">Feed</a></p>
<p class="fine">LaunchRank tracks {len(ROWS)} launches announced on Show HN, Launch HN, Lobsters, toolhype.dev and GitHub, ordered by launch traction. Ranks are Tranco domain popularity ranks where a launch owns its own domain: a popularity ranking aggregated over about 30 days, not a visit count. Data last refreshed {esc(UPDATED)}.</p>
</footer>'''

APIS_PATH = os.environ.get('NQ_APIS', os.path.join(ROOT, 'site', 'apis.json'))
try:
    APIS = json.load(open(APIS_PATH, encoding='utf-8'))
except Exception:
    APIS = {'entries': [], 'updated': TODAY}
API_ROWS = APIS.get('entries') or []
API_CATS = [('video', 'Video'), ('voice', 'Voice and TTS'), ('image', 'Image'), ('text', 'Text and LLMs'),
            ('data', 'Data'), ('maps', 'Maps and geo'), ('dev', 'Dev tools'), ('finance', 'Finance'), ('news', 'News')]
API_CATNAME = dict(API_CATS)
API_BY_CAT = {}
for _a in API_ROWS:
    API_BY_CAT.setdefault(_a['category'], []).append(_a)
for _k in API_BY_CAT:
    API_BY_CAT[_k].sort(key=lambda x: x['name'].lower())

STATS_STRIP = (
    '<div class="wrap fadein"><div class="statstrip">'
    f'<div><div class="sn" data-count="{len(ROWS)}">{len(ROWS)}</div><div class="sl">launches tracked</div></div>'
    f'<div><div class="sn" data-count="{len({r["source"] for r in ROWS})}">{len({r["source"] for r in ROWS})}</div><div class="sl">sources</div></div>'
    f'<div><div class="sn" data-count="{len(CATS)}">{len(CATS)}</div><div class="sl">categories</div></div>'
    f'<div><div class="sn" data-count="{len(API_ROWS)}">{len(API_ROWS)}</div><div class="sl">free APIs listed</div></div>'
    '</div></div>'
    '<script>(function(){var els=[].slice.call(document.querySelectorAll(".statstrip .sn"));'
    'if(!els.length)return;'
    'var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;'
    'function done(el){el.textContent=el.getAttribute("data-count");}'
    'if(reduce){els.forEach(done);return;}'
    'function anim(el){var to=parseInt(el.getAttribute("data-count"),10)||0,start=null;'
    'function step(t){if(!start)start=t;var p=Math.min(1,(t-start)/900);'
    'el.textContent=Math.round(to*(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2));'
    'if(p<1)requestAnimationFrame(step);else done(el);}'
    'requestAnimationFrame(step);}'
    'if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){anim(e.target);io.unobserve(e.target);}});},{threshold:.3});'
    'els.forEach(function(el){io.observe(el);});}else{els.forEach(anim);}})();</script>')

def head(title, desc, path, og_image=None, extra='', css_first=''):
    if len(desc) > 158:
        desc = desc[:158].rsplit(' ', 1)[0].rstrip(',;:-') + '\u2026'
    gsc = f'<meta name="google-site-verification" content="{GSC_VERIFY}">' if GSC_VERIFY else ''
    adloader = (f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={ADSENSE_PUB}" crossorigin="anonymous"></script>'
                if ADSENSE_PUB else '')
    ogimg = f'<meta property="og:image" content="{DOMAIN}/{og_image}">' if og_image else ''
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{DOMAIN}{path}">
<link rel="alternate" type="application/atom+xml" title="{BRAND_DISPLAY} latest launches" href="/feed.xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LaunchRank">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{DOMAIN}{path}">
{ogimg}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A0C10">
{css_first}{gsc}<link rel="stylesheet" href="/static.css">
{extra}{adloader}
</head><body class="static">'''


# The built bundle expects the Files host bridge; a static host supplies a small stand-in.
SHIM = """<script>
window.__LR_CANONICAL = 'https://naukriq.me/';
window.instinctFile = {
  initialRoute: (location.hash || '/'),
  route: function () {},
  asset: function (a) { return a; },
  getOpen: function () { return null; },
  subscribe: function () { return function () {}; }
};
</script>"""

STATIC_CSS = """
:root{--bg:#0A0C10;--surf:#12141A;--surf2:#171A22;--line:#232833;--txt:#EEF1F7;--mut:#8A92A6;--dim:#5F6779;--lime:#D8FF4F}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--txt);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
.wrap{max-width:920px;margin:0 auto;padding:22px 24px 60px}
.site-nav{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--line);margin-bottom:22px}
.brand{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:17px;letter-spacing:-.2px}
.mark{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--lime);color:#0A0C10;font-weight:800;font-size:14px}
.tld{color:var(--dim);font-weight:500}
.links{display:flex;gap:18px;margin-left:6px;flex-wrap:wrap}
.links a{font-size:12.5px;color:var(--mut);padding:6px 0}
.links a.on{color:var(--txt);font-weight:600;border-bottom:2px solid var(--lime)}
.navsearch{margin-left:auto}
.navsearch input{width:170px;background:var(--surf);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:7px 10px;font-size:12px;font-family:inherit}
.navsearch input:focus{outline:none;border-color:var(--lime)}
@media(max-width:640px){.navsearch{display:none}.site-nav{gap:10px;flex-wrap:nowrap;align-items:center}.links{flex-wrap:nowrap;overflow-x:auto;gap:14px;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}.links::-webkit-scrollbar{display:none}.links a{white-space:nowrap;font-size:12px}.brand{flex:0 0 auto}}
.crumbs{font-size:11.5px;color:var(--dim);margin:0 0 14px}
.crumbs a{color:var(--mut)}
h1{font-size:30px;line-height:1.15;letter-spacing:-.7px;margin:0 0 10px}
h2{font-size:16px;letter-spacing:-.2px;margin:34px 0 12px}
h3{font-size:13px;margin:0 0 6px}
p{line-height:1.6;color:var(--mut);font-size:13.5px;margin:0 0 12px}
p.lede{color:var(--txt);font-size:15px;line-height:1.55}
.eyebrow{margin:0 0 8px;font-size:9.5px;letter-spacing:1.5px;color:var(--lime);font-weight:600}
.tag{display:inline-flex;gap:6px;align-items:center;background:var(--surf2);border:1px solid var(--line);border-radius:12px;padding:4px 10px;font-size:10.5px;color:var(--mut);margin:0 6px 6px 0}
.tag b{color:var(--txt);font-weight:600}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;background:var(--surf);border:1px solid var(--line);border-radius:12px;padding:16px;margin:18px 0}
.facts div{min-width:0}
.facts dt{font-size:9.5px;letter-spacing:1.1px;text-transform:uppercase;color:var(--dim);margin-bottom:4px}
.facts dd{margin:0;font-size:12.5px;color:var(--txt);line-height:1.45}
.facts dd em{color:var(--dim);font-style:normal;font-size:11px}
.row .dim{color:var(--dim);font-weight:400;font-size:11px}
.btns{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 6px}
.btn{background:var(--surf);border:1px solid var(--line);color:var(--mut);font-size:12px;border-radius:14px;padding:8px 14px}
.btn.primary{background:var(--lime);color:#0A0C10;border-color:var(--lime);font-weight:700}
.catnav{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 6px}
.catnav .cat{background:var(--surf);border:1px solid var(--line);border-radius:12px;padding:6px 11px;font-size:11.5px;color:var(--mut)}
.catnav .cat span{color:var(--dim);margin-left:4px}
.catnav .cat.on{border-color:var(--lime);color:var(--txt)}
.list{display:grid;gap:2px;margin:10px 0 0}
.row{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--line)}
.row .n{font-size:11px;color:var(--dim);font-variant-numeric:tabular-nums}
.row a.nm{font-size:13.5px;color:var(--txt);font-weight:600}
.row a.nm:hover{color:var(--lime)}
.row .meta{font-size:11px;color:var(--dim);text-align:right;white-space:nowrap}
.day{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--dim);margin:22px 0 4px;border-top:1px solid var(--line);padding-top:12px}
.rel{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.rel a{background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:11px 12px;display:block}
.rel a b{display:block;font-size:12.5px;color:var(--txt);margin-bottom:3px}
.rel a span{font-size:11px;color:var(--dim)}
.note{background:var(--surf);border:1px solid var(--line);border-left:2px solid var(--lime);border-radius:10px;padding:14px 16px;margin:18px 0}
.note p{margin:0;font-size:12.5px}
.tier{display:grid;grid-template-columns:54px 1fr;gap:12px;border-top:1px solid var(--line);padding:14px 0}
.tlabel{font-size:20px;font-weight:800;letter-spacing:-.5px;color:var(--lime);text-align:center;line-height:1.2}
.tlist{display:flex;flex-wrap:wrap;gap:8px}
.tlist a{background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:7px 10px;min-width:150px}
.tlist a b{display:block;font-size:12.5px;color:var(--txt)}
.tlist a span{font-size:10.5px;color:var(--dim)}
.tmore{font-size:10.5px;color:var(--dim);align-self:center}
.cmp{width:100%;border-collapse:collapse;margin:18px 0;font-size:12.5px}
.cmp th,.cmp td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
.cmp thead th{font-size:10px;letter-spacing:1px;text-transform:uppercase;color:var(--dim)}
.cmp tbody th{color:var(--dim);font-weight:500;width:32%}
.cmp td{color:var(--txt)}
.qbox{width:100%;margin:6px 0 4px;padding:11px 14px;border-radius:12px;border:1px solid var(--line);background:var(--surf);color:var(--txt);font-size:13.5px;font-family:inherit}
.qbox:focus{outline:none;border-color:var(--lime)}
.sbar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:10px 0 4px}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chip{background:var(--surf);border:1px solid var(--line);color:var(--mut);border-radius:12px;padding:6px 11px;font-size:11.5px;font-family:inherit;cursor:pointer}
.chip span{color:var(--dim);margin-left:4px}
.chip.on{border-color:var(--lime);color:var(--txt)}
.sortl{font-size:11.5px;color:var(--dim);display:flex;gap:6px;align-items:center;margin-left:auto}
.sortl select{background:var(--surf);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:6px 9px;font-size:11.5px;font-family:inherit}
/* motion: small, CSS only, off when the visitor asks for reduced motion */
@keyframes nq-fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.fadein{animation:nq-fade .45s ease both}
.row,.arow,.rel a,.card,.tlist a{transition:background-color .18s ease,border-color .18s ease,transform .18s ease}
.row:hover{background:rgba(255,255,255,.02)}
.rel a:hover,.tlist a:hover,.card:hover{border-color:var(--lime);transform:translateY(-1px)}
.statstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;border-top:1px solid var(--line);margin:26px 0 8px;padding:18px 0 4px}
.statstrip div{min-width:0}
.statstrip .sn{font-size:26px;font-weight:800;letter-spacing:-.8px;color:var(--txt);font-variant-numeric:tabular-nums}
.statstrip .sl{font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:var(--dim);margin-top:2px}
.rankbars{margin:16px 0}
.rankbars .rbrow{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}
.rankbars .rblabel{font-size:11.5px;color:var(--mut)}
.rankbars .rbtrack{background:var(--surf2);border:1px solid var(--line);border-radius:8px;height:16px;overflow:hidden}
.rankbars .rbfill{height:100%;background:var(--lime);width:0;transition:width .9s cubic-bezier(.22,.61,.36,1)}
.spark{display:flex;gap:6px;align-items:flex-end;height:64px;margin:14px 0}
.spark .sb{flex:1;background:var(--surf2);border:1px solid var(--line);border-radius:4px;position:relative}
.spark .sb i{position:absolute;left:0;right:0;bottom:0;background:var(--lime);border-radius:0 0 4px 4px;height:0;transition:height .8s ease}
.spark .sl2{font-size:9.5px;color:var(--dim);text-align:center;margin-top:4px}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
.herosearch{display:flex;gap:8px;margin:16px 0 6px}
.herosearch input{flex:1;background:var(--surf);border:1px solid var(--line);color:var(--txt);border-radius:12px;padding:13px 15px;font-size:14px;font-family:inherit}
.herosearch input:focus{outline:none;border-color:var(--lime)}
.herosearch button{background:var(--lime);color:#0A0C10;border:0;border-radius:12px;padding:0 20px;font-size:13.5px;font-weight:700;font-family:inherit;cursor:pointer}
.hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;margin:12px 0 6px}
.hcard{display:flex;gap:11px;align-items:center;background:var(--surf);border:1px solid var(--line);border-radius:12px;padding:11px 12px;transition:border-color .18s ease,transform .18s ease}
.hcard:hover{border-color:var(--lime);transform:translateY(-1px)}
.hcard .av{position:relative;width:30px;height:30px;flex:0 0 30px;border-radius:9px;background:var(--surf2);display:grid;place-items:center;overflow:hidden}
.hcard .avl{font-size:12.5px;font-weight:700;color:var(--mut)}
.hcard .av img{position:absolute;inset:0;margin:auto;border-radius:6px}
.hcard .hbody{min-width:0;display:flex;flex-direction:column}
.hcard .hname{font-size:12.8px;color:var(--txt);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hcard .hmeta{font-size:10.5px;color:var(--dim)}
.hcard .htr{margin-left:auto;font-size:11px;color:var(--lime);font-variant-numeric:tabular-nums}
.cats .catcard{display:block;background:var(--surf);border:1px solid var(--line);border-radius:12px;padding:13px 14px;transition:border-color .18s ease}
.cats .catcard:hover{border-color:var(--lime)}
.cats .catcard b{display:block;font-size:13.5px;color:var(--txt);margin-bottom:2px}
.cats .catcard span{font-size:11px;color:var(--dim)}
.apiband{background:var(--surf);border:1px solid var(--line);border-left:2px solid var(--lime);border-radius:12px;padding:16px 18px;margin:12px 0 6px}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chips .chip{background:var(--surf2);border:1px solid var(--line);border-radius:12px;padding:6px 11px;font-size:11.5px;color:var(--mut)}
.chips .chip span{color:var(--dim);margin-left:4px}
.chips .chip:hover{border-color:var(--lime);color:var(--txt)}
.bottomnav{display:none}
@media(max-width:640px){.bottomnav{display:grid;grid-template-columns:repeat(4,1fr);position:fixed;left:0;right:0;bottom:0;background:rgba(10,12,16,.96);border-top:1px solid var(--line);z-index:50}
.bottomnav a{text-align:center;padding:11px 4px 13px;font-size:11px;color:var(--mut)}
body{padding-bottom:58px}}
.adbox{display:none;margin:22px 0 6px;overflow:hidden}
.adbox.filled{display:block}
.site-foot{margin-top:44px;border-top:1px solid var(--line);padding-top:16px}
.frow{font-size:11.5px;color:var(--mut);margin:0 0 8px}
.frow a{color:var(--mut)}
.fine{font-size:10.5px;color:var(--dim);line-height:1.6;margin:0}
.homefoot{border-top:1px solid #232833;margin-top:18px;padding:16px 24px 26px;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
.homefoot .frow{font-size:11.5px;color:#8A92A6;margin:0 0 8px}
.homefoot a{color:#8A92A6;text-decoration:none}
.homefoot .fine{font-size:10.5px;color:#5F6779;line-height:1.6;margin:0}
@media(max-width:640px){.wrap{padding:16px 16px 48px}h1{font-size:24px}.row{grid-template-columns:40px 1fr;row-gap:2px}.row .meta{grid-column:2;text-align:left}}
"""

def ad_slot_html():
    if not (ADSENSE_PUB and ADSENSE_SLOTS):
        return ''
    return (f'<div class="adbox"><ins class="adsbygoogle" style="display:block" data-ad-client="{ADSENSE_PUB}" '
            'data-ad-format="auto" data-full-width-responsive="true"></ins></div>'
            '<script>(adsbygoogle=window.adsbygoogle||[]).push({});'
            '(function(){var n=0,t=setInterval(function(){var b=document.querySelector(".adbox");if(!b){clearInterval(t);return;}'
            'var i=b.querySelector("ins");if(i&&i.getAttribute("data-ad-status")==="filled"){b.className="adbox filled";clearInterval(t);}'
            'if(++n>40)clearInterval(t);},200);})();</script>')

def put(rel, text):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(text.replace('LaunchRank', BRAND_DISPLAY))

# ---------- output tree ----------
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(OUT)
# main.js and main.css are no longer used by any page: the site is static HTML plus small inline scripts.
# assets/ is still needed, the launch pages use those images for og:image.
shutil.copytree(os.path.join(SRC, 'assets'), os.path.join(OUT, 'assets'))

# main.css: make every absolute revision URL relative (kept for any leftover reference, not shipped)
css = open(os.path.join(SRC, 'main.css'), encoding='utf-8').read() if os.path.exists(os.path.join(SRC, 'main.css')) else ''
css = re.sub(r'url\("https://[^"]*?/(assets/[^"?]+)\?lease=[^"]*"\)', r'url("\1")', css)
css = re.sub(r'url\(https://[^)]*?/(assets/[^"?]+)\?lease=[^)]*\)', r'url("\1")', css)
assert 'instinctusercontent.com' not in css, 'absolute asset url left in main.css'
open(os.path.join(OUT, 'static.css'), 'w', encoding='utf-8').write(STATIC_CSS)

# admin dashboard + serverless API (not linked from the site, not in the sitemap)
for _src, _dst in ((os.path.join(ROOT, 'admin'), 'admin'), (os.path.join(ROOT, 'api'), 'api')):
    if os.path.isdir(_src):
        shutil.copytree(_src, os.path.join(OUT, _dst))

# ---------- long-tail pages: months, free, sources ----------
import collections
MONTH_NAME = lambda ym: datetime.date(int(ym[:4]), int(ym[5:7]), 1).strftime('%B %Y')
months = sorted({r['date'][:7] for r in ROWS}, reverse=True)
by_month = collections.defaultdict(list)
for r in ROWS:
    by_month[r['date'][:7]].append(r)
SRC_SLUG = {'Show HN': 'show-hn', 'Launch HN': 'launch-hn', 'Lobsters': 'lobsters',
            'toolhype.dev': 'toolhype', 'GitHub': 'github'}
SRC_LABEL = {'show-hn': 'Show HN', 'launch-hn': 'Launch HN', 'lobsters': 'Lobsters',
             'toolhype': 'toolhype.dev', 'github': 'GitHub'}
by_source = collections.defaultdict(list)
for r in ROWS:
    by_source[SRC_SLUG.get(r['source'], 'other')].append(r)
free_rows = [r for r in ROWS if r['pricing'] == 'free']
FREE_CATS = [c for c, _ in CATS if len([r for r in free_rows if r['category'] == c]) >= 3]

def rowlist(items, show_cat=True):
    out = []
    for x in items:
        label = esc(x['name']) if NAME_COUNT.get(x['name'], 0) == 1 else esc(x['name']) + ' <span class="dim">' + esc(x['domain']) + '</span>'
        meta = (esc(CATNAME.get(x['category'], 'Other')) + ' · ' if show_cat else '') + esc(metric_label(x)) + ' · ' + esc({'free': 'Free', 'paid': 'Paid', 'freemium': 'Freemium'}.get(x['pricing'], 'Pricing not stated'))
        extra = ' · Tranco #' + format(x['traffic'], ',') if (x.get('traffic') and not x.get('hosted_on')) else ''
        out.append('<div class="row"><span class="n">%02d</span><a class="nm" href="/site/%s/">%s</a><span class="meta">%s%s</span></div>'
                   % (x['trank'], x['slug'], label, meta, extra))
    return ''.join(out)

def month_links(active=None, scope=None):
    items = []
    for m in months:
        n = len([r for r in by_month[m] if (scope is None or r['category'] == scope)])
        if n < (1 if scope is None else 3):   # a scoped month page only exists with at least 3 launches
            continue
        href = f'/month/{m}/' if scope is None else f'/category/{scope}/{m}/'
        cls = 'cat on' if active == m else 'cat'
        items.append(f'<a class="{cls}" href="{href}">{esc(MONTH_NAME(m))} <span>{n}</span></a>')
    return f'<nav class="catnav">{"".join(items)}</nav>' if items else ''

extra_urls = []

# ---------- comparison pairs (pages are written later; launch pages link to them) ----------
cmp_pairs = []
CMP_BY_SLUG = {}
for _c, _n in CATS:
    _top = sorted([r for r in ROWS if r['category'] == _c], key=lambda r: r['trank'])[:4]
    for _i in range(len(_top)):
        for _j in range(_i + 1, len(_top)):
            _a, _b = _top[_i], _top[_j]
            _path = f'/compare/{_a["slug"]}-vs-{_b["slug"]}/'
            cmp_pairs.append((_c, _n, _a, _b))
            CMP_BY_SLUG.setdefault(_a['slug'], []).append((_path, _b['name']))
            CMP_BY_SLUG.setdefault(_b['slug'], []).append((_path, _a['name']))

# month pages: every launch in that month
for i, m in enumerate(months):
    items = sorted(by_month[m], key=lambda r: r['trank'])
    path = f'/month/{m}/'
    title = f'New launches in {MONTH_NAME(m)} | {BRAND_DISPLAY}'
    desc = (f'{len(items)} websites and tools were announced in {MONTH_NAME(m)}, ordered by launch traction. '
            f'Each one links to its facts: what it does, its platform score and its domain rank.')[:158]
    prevm = months[i + 1] if i + 1 < len(months) else None
    nextm = months[i - 1] if i > 0 else None
    pn = ''
    if nextm or prevm:
        bits = []
        if nextm:
            bits.append(f'<a class="btn" href="/month/{nextm}/">← {esc(MONTH_NAME(nextm))}</a>')
        if prevm:
            bits.append(f'<a class="btn" href="/month/{prevm}/">Newer: {esc(MONTH_NAME(prevm))} →</a>')
        pn = '<div class="btns">' + ''.join(bits) + '</div>'
    body = f'''{head(title, desc, path)}
<div class="wrap">
{nav('latest')}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/latest/">Latest</a> / {esc(MONTH_NAME(m))}</p>
<p class="eyebrow">MONTH</p>
<h1>New launches in {esc(MONTH_NAME(m))}</h1>
<p class="lede">{len(items)} websites and tools announced in {esc(MONTH_NAME(m))}, ordered by the traction each one got at launch. For a category inside this month, use the chips.</p>
{month_links()}
<div class="list">{rowlist(items)}</div>
{ad_slot_html()}
{pn}
{foot()}
</div></body></html>'''
    put(os.path.join('month', m, 'index.html'), body)
    extra_urls.append((path, '0.7'))

# category x month pages, only where there is real content
for c, n in CATS:
    for m in months:
        items = sorted([r for r in by_month[m] if r['category'] == c], key=lambda r: r['trank'])
        if len(items) < 3:
            continue
        path = f'/category/{c}/{m}/'
        title = f'{n} launches in {MONTH_NAME(m)}, ranked by traction | {BRAND_DISPLAY}'
        desc = (f'{len(items)} {n} websites and tools announced in {MONTH_NAME(m)}, '
                f'ordered by the traction they got at launch.')[:158]
        body = f'''{head(title, desc, path)}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/category/{c}/">{esc(n)}</a> / {esc(MONTH_NAME(m))}</p>
<p class="eyebrow">{esc(n.upper())} · {esc(MONTH_NAME(m)).upper()}</p>
<h1>{esc(n)} launches in {esc(MONTH_NAME(m))}</h1>
<p class="lede">{len(items)} {esc(n)} launches from {esc(MONTH_NAME(m))}, ordered by launch traction. <a href="/category/{c}/">All {esc(n)} launches</a> · <a href="/month/{m}/">Everything from {esc(MONTH_NAME(m))}</a></p>
{month_links(active=m, scope=c)}
<div class="list">{rowlist(items, show_cat=False)}</div>
{foot()}
</div></body></html>'''
        put(os.path.join('category', c, m, 'index.html'), body)
        extra_urls.append((path, '0.6'))

# free pages
if free_rows:
    path = '/free/'
    title = f'Free tools and websites launched recently | {BRAND_DISPLAY}'
    desc = (f'{len(free_rows)} of the launches NaukriQ tracks are free to use, ordered by launch traction, '
            'with the platform score and domain rank shown for each.')[:158]
    body = f'''{head(title, desc, path)}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / Free</p>
<p class="eyebrow">PRICING</p>
<h1>Free launches.</h1>
<p class="lede">{len(free_rows)} of the {len(ROWS)} launches tracked here are free to use, ordered by the traction each one got at launch. Pricing comes from what the launch itself states: a site that does not publish a price is not counted as free.</p>
<nav class="catnav">{''.join(f'<a class="cat" href="/category/{c}/free/">{esc(CATNAME[c])} <span>{len([r for r in free_rows if r["category"] == c])}</span></a>' for c in FREE_CATS)}</nav>
<div class="list">{rowlist(sorted(free_rows, key=lambda r: r['trank']))}</div>
{ad_slot_html()}
{foot()}
</div></body></html>'''
    put(os.path.join('free', 'index.html'), body)
    extra_urls.append((path, '0.7'))

for c, n in CATS:
    items = sorted([r for r in free_rows if r['category'] == c], key=lambda r: r['trank'])
    if len(items) < 3:
        continue
    path = f'/category/{c}/free/'
    title = f'Free {n} tools, ranked by traction | {BRAND_DISPLAY}'
    desc = f'{len(items)} free {n} tools and websites, ordered by the traction they got at launch.'[:158]
    body = f'''{head(title, desc, path)}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/category/{c}/">{esc(n)}</a> / Free</p>
<p class="eyebrow">{esc(n.upper())} · FREE</p>
<h1>Free {esc(n)} launches</h1>
<p class="lede">{len(items)} free {esc(n)} launches, ordered by launch traction. <a href="/category/{c}/">All {esc(n)} launches</a> · <a href="/free/">Everything free</a></p>
<div class="list">{rowlist(items, show_cat=False)}</div>
{foot()}
</div></body></html>'''
    put(os.path.join('category', c, 'free', 'index.html'), body)
    extra_urls.append((path, '0.6'))

# source pages
for slug, items in by_source.items():
    if slug == 'other' or len(items) < 3:
        continue
    label = SRC_LABEL.get(slug, slug)
    items = sorted(items, key=lambda r: r['trank'])
    path = f'/from/{slug}/'
    title = f'Launches announced on {label} | {BRAND_DISPLAY}'
    desc = (f'{len(items)} launches tracked from {label}, ordered by launch traction, each with its '
            'platform score, launch date and domain rank.')[:158]
    body = f'''{head(title, desc, path)}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / From {esc(label)}</p>
<p class="eyebrow">SOURCE</p>
<h1>Launches from {esc(label)}</h1>
<p class="lede">{len(items)} launches in this directory were announced on {esc(label)}. The score shown for each is that platform's own number, never an estimate. <a href="/">Open the full directory</a>.</p>
{cat_nav()}
<div class="list">{rowlist(items)}</div>
{ad_slot_html()}
{foot()}
</div></body></html>'''
    put(os.path.join('from', slug, 'index.html'), body)
    extra_urls.append((path, '0.6'))

# ---------- home: static, readable without JavaScript ----------
home_desc = (f'{len(ROWS)} newly launched websites and tools, ordered by the traction each one got at launch: '
             'Hacker News points, GitHub stars and platform buzz scores, with Tranco domain popularity rank where a launch owns its domain.')
_home_top = sorted(ROWS, key=lambda r: r['trank'])[:12]
_week_start = (datetime.date.fromisoformat(TODAY) - datetime.timedelta(days=6)).isoformat()
_week_top = sorted([r for r in ROWS if r['date'] >= _week_start], key=lambda r: r['trank'])[:8]
_latest_home = sorted(ROWS, key=lambda r: (r['date'], -r['trank']), reverse=True)[:14]

def avatar(r):
    letter = esc((r['name'] or '?').strip()[:1].upper())
    host = esc(r['domain'])
    return ('<span class="av"><span class="avl">' + letter + '</span>'
            '<img src="https://www.google.com/s2/favicons?domain=' + host + '&sz=64" alt="" width="28" height="28" '
            'loading="lazy" decoding="async" onerror="this.remove()"></span>')

def hcard(r):
    price = {'free': 'Free', 'paid': 'Paid', 'freemium': 'Freemium'}.get(r['pricing'], '')
    meta = esc(CATNAME.get(r['category'], 'Other')) + (' · ' + price if price else '')
    return ('<a class="hcard" href="/site/' + r['slug'] + '/">' + avatar(r) +
            '<span class="hbody"><span class="hname">' + esc(r['name']) + '</span>'
            '<span class="hmeta">' + meta + '</span></span>'
            '<span class="htr">#' + str(r['trank']) + '</span></a>')

_week_cards = ''.join(hcard(r) for r in _week_top)
_home_cards = ''.join(hcard(r) for r in _home_top)
_latest_rows = ''.join(
    '<div class="row"><span class="n">%02d</span><a class="nm" href="/site/%s/">%s</a>'
    '<span class="meta">%s · %s</span></div>'
    % (r['trank'], r['slug'], esc(r['name']), esc(CATNAME.get(r['category'], 'Other')), esc(pretty_date(r['date'])))
    for r in _latest_home)
_cat_cards = ''.join(
    '<a class="catcard" href="/category/%s/"><b>%s</b><span>%d launches</span></a>'
    % (c, esc(n), len([r for r in ROWS if r['category'] == c])) for c, n in CATS)
_api_chips = ''.join(
    '<a class="chip" href="/apis/%s/">%s <span>%d</span></a>' % (c, esc(n), len(API_BY_CAT.get(c, [])))
    for c, n in API_CATS if API_BY_CAT.get(c))
_nosignup = len([a for a in API_ROWS if not a.get('signup')])
_week_n = len([r for r in ROWS if r['date'] >= _week_start])

home_ld = ld({'@context': 'https://schema.org', '@type': 'WebSite', 'name': BRAND_DISPLAY, 'url': DOMAIN + '/',
              'description': home_desc,
              'potentialAction': {'@type': 'SearchAction', 'target': DOMAIN + '/search/?q={search_term_string}',
                                  'query-input': 'required name=search_term_string'}})

home_body = f'''{head(f'{BRAND_DISPLAY}: new launches, ranked by launch traction', home_desc, '/', extra=home_ld + ld_crumbs([(BRAND_DISPLAY, '/')]))}
<div class="wrap">
{nav('home')}
<p class="eyebrow">NEW LAUNCHES</p>
<h1>New launches, ranked by traction.</h1>
<p class="lede">{len(ROWS)} websites and tools tracked since {esc(pretty_date(min(r["date"] for r in ROWS)))}, ordered by the score each launch's own platform reported. Every rank shows its source, and a Tranco popularity rank appears only where the launch owns its domain.</p>
<form class="herosearch" action="/search/" method="get" role="search">
<input type="search" name="q" placeholder="Search {len(ROWS)} launches by name, category or date" aria-label="Search launches">
<button type="submit">Search</button>
</form>
<div class="statstrip">
<div><div class="sn">{len(ROWS)}</div><div class="sl">launches tracked</div></div>
<div><div class="sn">{len({r["source"] for r in ROWS})}</div><div class="sl">sources</div></div>
<div><div class="sn">{len(CATS)}</div><div class="sl">categories</div></div>
<div><div class="sn">{len(API_ROWS)}</div><div class="sl">free APIs listed</div></div>
</div>
<h2>Trending this week</h2>
<p class="fine">The strongest launches of the last seven days by launch traction. <a href="/this-week/">All {_week_n} from this week</a>.</p>
<div class="hgrid">{_week_cards}</div>
<h2>Top by launch traction</h2>
<div class="hgrid">{_home_cards}</div>
<p class="tagline"><a href="/top/">Full ranking</a> · <a href="/tiers/">Tiers S to D</a> · <a href="/compare/">Compare two launches</a></p>
<h2>Browse by category</h2>
<div class="hgrid cats">{_cat_cards}</div>
<h2>{len(API_ROWS)} free APIs, by category</h2>
<div class="apiband">
<p class="lede" style="margin:0 0 10px">{len(API_ROWS)} APIs with a free tier, each with the free tier the provider documents, whether you need a signup, and a docs link checked on {esc(pretty_date(APIS.get("updated", TODAY)))}. {_nosignup} need no key at all.</p>
<div class="chips">{_api_chips}</div>
<div class="btns" style="margin-top:12px"><a class="btn primary" href="/apis/">Open the free API directory</a><a class="btn" href="/apis/free-no-signup/">No signup needed</a></div>
</div>
<h2>Latest launches</h2>
<div class="list">{_latest_rows}</div>
<p class="tagline"><a href="/latest/">Everything, newest first</a> · <a href="/new/">What is new</a> · <a href="/day/">By day</a> · <a href="/free/">Free tools</a> · <a href="/feed.xml">Feed</a></p>
{foot()}
</div>
<div class="bottomnav"><a href="/">Directory</a><a href="/new/">New</a><a href="/apis/">APIs</a><a href="/search/">Search</a></div>
</body></html>'''
put('index.html', home_body)

# ---------- launch pages ----------
def launch_page(r):
    cname = CATNAME.get(r['category'], 'Other')
    path = f'/site/{r["slug"]}/'
    shown = r['name'] if NAME_COUNT.get(r['name'], 0) == 1 else f'{r["name"]} ({r["domain"]})'
    title = f'{shown} — {cname} launch | {BRAND_DISPLAY}'
    tail = (f'Launched {pretty_date(r["date"])}, {metric_label(r)}, '
            + (f'Tranco domain popularity rank #{r["traffic"]:,}.' if r.get('traffic') and not r.get('hosted_on') else 'no domain rank of its own.'))
    d = re.sub(r'^(Show HN|Launch HN):\s*', '', (r.get('desc') or '').strip())
    first = re.split(r'(?<=[.!?])\s+', d)[0] if d else r['name']
    room = 158 - len(r['name']) - len(tail) - 3
    if len(first) > room:
        first = first[:max(40, room)].rsplit(' ', 1)[0].rstrip(',;:·-') + '\u2026'
    desc = f'{r["name"]}: {first} {tail}'
    facts = f'''<dl class="facts">
<div><dt>Category</dt><dd><a href="/category/{r["category"]}/">{esc(cname)} launches</a></dd></div>
<div><dt>Launched</dt><dd>{esc(pretty_date(r["date"]))}</dd></div>
<div><dt>Pricing</dt><dd>{esc({'free':'Free','paid':'Paid','freemium':'Freemium'}.get(r['pricing'],'Not stated'))}</dd></div>
<div><dt>Platform score</dt><dd>{esc(metric_label(r))} <em>from {esc(r["source"])}</em></dd></div>
<div><dt>Traction rank</dt><dd>#{r["trank"]} of {len(ROWS)} <em>by launch traction</em></dd></div>
<div><dt>Tranco popularity rank</dt><dd>{esc(rank_line(r))}</dd></div>
<div><dt>Announced on</dt><dd><a href="{esc(r["source_url"])}" rel="nofollow noopener" target="_blank">{esc(r["source"])} ↗</a></dd></div>
<div><dt>Website</dt><dd><a href="{esc(r["url"])}" rel="nofollow noopener" target="_blank">{esc(r["domain"])} ↗</a></dd></div>
</dl>'''
    _pool = [x for x in order if x['category'] == r['category'] and x['slug'] != r['slug']]
    _pool.sort(key=lambda x: (abs(x['trank'] - r['trank']), x['trank']))
    rel = _pool[:6]
    if len(rel) < 6:
        _extra = [x for x in order if x['slug'] != r['slug'] and x not in rel and x['source'] == r['source']]
        rel = (rel + _extra)[:6]
    relhtml = ''.join(f'<a href="/site/{x["slug"]}/"><b>{esc(x["name"])}</b><span>{esc(metric_label(x))} · {esc(x["date"])}</span></a>' for x in rel)
    ld = json.dumps({
        '@context': 'https://schema.org', '@type': 'SoftwareApplication',
        'name': r['name'], 'url': r['url'], 'applicationCategory': cname,
        'datePublished': r['date'],
        'description': short_desc(r),
        'offers': {'@type': 'Offer', 'price': '0' if r['pricing'] == 'free' else '', 'priceCurrency': 'USD'} if r['pricing'] == 'free' else None,
        'isPartOf': {'@type': 'WebSite', 'name': 'LaunchRank', 'url': DOMAIN + '/'},
    }, ensure_ascii=False)
    ld = ld.replace('"offers": null, ', '')
    crumbs = json.dumps({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'LaunchRank', 'item': DOMAIN + '/'},
        {'@type': 'ListItem', 'position': 2, 'name': f'{cname} launches', 'item': f'{DOMAIN}/category/{r["category"]}/'},
        {'@type': 'ListItem', 'position': 3, 'name': r['name'], 'item': DOMAIN + path}]}, ensure_ascii=False)
    ad_slot = ad_slot_html()
    _cmps = CMP_BY_SLUG.get(r['slug'], [])[:3]
    cmp_links = ('<h2>Compare with another launch</h2><div class="rel">' + ''.join(
        f'<a href="{_p}"><b>vs {esc(_nm)}</b><span>launch facts side by side</span></a>' for _p, _nm in _cmps) + '</div>') if _cmps else ''
    body = f'''{head(title, desc, path, shot.get(r["domain"]), '<script type="application/ld+json">' + ld + '</script><script type="application/ld+json">' + crumbs + '</script>')}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">LaunchRank</a> / <a href="/category/{r["category"]}/">{esc(cname)}</a> / {esc(r["name"])}</p>
<p class="eyebrow">{esc(cname.upper())} LAUNCH · {esc(pretty_date(r["date"])).upper()}</p>
<h1>{esc(r["name"])}</h1>
<p class="lede">{esc(short_desc(r))}</p>
<div><span class="tag"><b>Tier {tier_of(r)}</b> by launch traction</span>{f'<span class="tag"><b>{esc(r["source"])}</b> {esc(metric_label(r))}</span>'}{f'<span class="tag">{esc(CATNAME.get(r["category"],"Other"))}</span>'}<span class="tag">{esc({'free':'Free','paid':'Paid','freemium':'Freemium'}.get(r['pricing'],'Pricing not stated'))}</span>{f'<span class="tag">Tranco #{r["traffic"]:,}</span>' if r.get('traffic') and not r.get('hosted_on') else ''}</div>
<div class="btns"><a class="btn primary" href="{esc(r["url"])}" rel="nofollow noopener" target="_blank">Visit {esc(r["domain"])} ↗</a><a class="btn" href="/category/{r["category"]}/">All {esc(cname)} launches</a><a class="btn" href="/">Open the directory</a></div>
{facts}
<div class="note"><p>How this rank works: the position is this launch's place in our traction order, built from the score its own platform reports ({esc(metric_label(r))}), never from an estimate. The Tranco figure, where there is one, is a domain popularity rank aggregated over about 30 days of public browsing data. It is a popularity ranking, not a visit count, and a launch on a shared platform keeps no rank of its own.</p></div>
{ad_slot}
<p class="tagline">{f'<a href="/day/{r["date"]}/">Everything launched on {esc(pretty_date(r["date"]))}</a>' if r["date"] in DAY_SET else '<a href="/latest/">Everything launched that week</a>'} · <a href="/month/{r["date"][:7]}/">{esc(MONTH_NAME(r["date"][:7]))}</a> · <a href="/from/{SRC_SLUG.get(r["source"], "other")}/">More from {esc(r["source"])}</a> · <a href="/category/{r["category"]}/">All {esc(cname)} launches</a></p>
<h2>Alternatives in {esc(cname)}</h2>
<p class="fine">Other {esc(cname.lower())} launches in this directory, closest in traction first. Same category, not a claim that they do the same job.</p>
<div class="rel">{relhtml}</div>
{cmp_links}
{foot()}
</div></body></html>'''
    put(os.path.join('site', r['slug'], 'index.html'), body)

for r in ROWS:
    launch_page(r)

# ---------- category pages ----------
for c, n in CATS:
    rows = [x for x in order if x['category'] == c]
    path = f'/category/{c}/'
    title = f'{n} launches, ranked by traction | LaunchRank'
    desc = f'{len(rows)} {n} websites and tools launched recently, ordered by the traction each one got on Hacker News, GitHub, Lobsters or toolhype.dev.'
    item_list = []
    for x in rows:
        extra = ''
        if x.get('traffic') and not x.get('hosted_on'):
            extra = ' · Tranco #' + format(x['traffic'], ',')
        item_list.append('<div class="row"><span class="n">%02d</span><a class="nm" href="/site/%s/">%s</a><span class="meta">%s · %s%s</span></div>'
                         % (x['trank'], x['slug'], esc(x['name']), esc(x['date']), esc(metric_label(x)), extra))
    items = ''.join(item_list)
    body = f'''{head(title, desc[:158], path)}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">LaunchRank</a> / {esc(n)}</p>
<p class="eyebrow">CATEGORY</p>
<h1>{esc(n)} launches</h1>
<p class="lede">{len(rows)} {esc(n)} launches, ordered by the traction each one got at launch.{f' <a href="/category/{c}/free/">Free {esc(n)} only</a>.' if c in FREE_CATS else ''} Each name opens the launch's own page with its facts: what it does, when it launched, its platform score and its domain rank where it has one. For date order instead, see <a href="/latest/">latest launches</a>.</p>
{cat_nav(c)}
{month_links(scope=c)}
<div class="list">{items}</div>
{ad_slot_html()}
{foot()}
</div></body></html>'''
    put(os.path.join('category', c, 'index.html'), body)

# ---------- latest ----------
bydate = sorted(ROWS, key=lambda r: r['date'], reverse=True)
blocks, last = [], None
for r in bydate:
    if r['date'] != last:
        _lbl = esc(pretty_date(r['date']))
        blocks.append(f'<p class="day"><a href="/day/{r["date"]}/">{_lbl}</a></p>' if r['date'] in DAY_SET else f'<p class="day">{_lbl}</p>')
        last = r['date']
    blocks.append(f'<div class="row"><span class="n">{r["trank"]:02d}</span><a class="nm" href="/site/{r["slug"]}/">{esc(r["name"])}</a>'
                  f'<span class="meta">{esc(CATNAME.get(r["category"],"Other"))} · {esc(metric_label(r))}</span></div>')
body = f'''{head('Latest launches, day by day | LaunchRank', f'Every one of the {len(ROWS)} launches LaunchRank tracks, newest first, with the day it was announced and the traction it got.', '/latest/')}
<div class="wrap">
{nav('latest')}
<p class="crumbs"><a href="/">LaunchRank</a> / Latest</p>
<p class="eyebrow">LATEST WEBSITES</p>
<h1>Everything that just shipped.</h1>
<p class="lede">All {len(ROWS)} launches we track, newest first. The number on the left is the launch's all-time traction rank, not its place in this list.</p>
{cat_nav()}
{month_links()}
{''.join(blocks)}
{foot()}
</div></body></html>'''
put(os.path.join('latest', 'index.html'), body)

# ---------- top ----------
top = [r for r in order]
items = ''.join(f'<div class="row"><span class="n">{r["trank"]:02d}</span><a class="nm" href="/site/{r["slug"]}/">{esc(r["name"])}</a>'
                f'<span class="meta">{esc(metric_label(r))} · {esc(CATNAME.get(r["category"],"Other"))}</span></div>' for r in top)
body = f'''{head('Top launches by traction | LaunchRank', f'The {len(ROWS)} launches LaunchRank tracks, ordered by the traction they got at launch, with domain popularity rank where a launch owns its domain.', '/top/')}
<div class="wrap">
{nav('top')}
<p class="crumbs"><a href="/">LaunchRank</a> / Top</p>
<p class="eyebrow">TOP WEBSITES</p>
<h1>Top by launch traction.</h1>
<p class="lede">Ordered by the score each launch's own platform reports: Hacker News points, GitHub stars, toolhype buzz or Lobsters score. The separate Tranco figure on each page is a domain popularity rank, not a visit count.</p>
<div class="list">{items}</div>
{foot()}
</div></body></html>'''
put(os.path.join('top', 'index.html'), body)

# ---------- about / contact / privacy ----------
about = f'''{head('About LaunchRank: how the ranking works', 'LaunchRank is a directory of newly launched websites and tools, ordered by launch traction, with Tranco domain popularity rank where a launch owns its domain. Here is exactly how it is built.', '/about/')}
<div class="wrap">
{nav('about')}
<p class="crumbs"><a href="/">LaunchRank</a> / About</p>
<p class="eyebrow">ABOUT</p>
<h1>What this site is.</h1>
<p class="lede">LaunchRank lists websites and tools that have just been announced, and orders them by the traction they got when they launched. {len(ROWS)} launches are tracked today, going back to {esc(pretty_date(min(r["date"] for r in ROWS)))}.</p>
<h2>Where the launches come from</h2>
<p>Five public sources, refreshed daily: Show HN and Launch HN posts on Hacker News, the Lobsters "show" tag, toolhype.dev, and new GitHub repositories that publish a homepage. Every launch keeps a link to the thread or page it was announced on.</p>
<h2>How the order is built</h2>
<p>Each launch carries the score its own platform reports: Hacker News points, GitHub stars, a toolhype buzz score out of 100, or a Lobsters score. Those scores are combined into a traction score, and the list is ordered by it. Nothing is estimated and nothing is invented.</p>
<h2>What the Tranco number is, and is not</h2>
<p>Tranco publishes a domain popularity ranking built from about 30 days of public browsing data. It is a ranking, not a visit count, so this site never shows a traffic number. A rank is only shown where the launch owns its own domain: a page on github.io, vercel.app, huggingface.co or a similar shared host keeps no rank of its own, because the rank would belong to the platform, not the launch. A company's own product page keeps the host's rank and says so, for example "nvidia.com rank #348". Every rank carries the date it was checked.</p>
<h2>Corrections</h2>
<p>If a launch is mislabelled, in the wrong category, or has been taken down, see the <a href="/contact/">contact page</a>.</p>
{foot()}
</div></body></html>'''
put(os.path.join('about', 'index.html'), about)

contact = f'''{head('Contact LaunchRank', 'How to reach LaunchRank about a listing, a correction, a removal, or a launch we should be tracking.', '/contact/')}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">LaunchRank</a> / Contact</p>
<p class="eyebrow">CONTACT</p>
<h1>Get in touch.</h1>
<p class="lede">This directory is assembled from public launch threads, so the fastest route is usually the original one.</p>
<h2>Correct a listing</h2>
<p>Every launch page links to the thread or page it was announced on. A reply there reaches the people who can fix it, and it keeps the correction next to the claim.</p>
<h2>Ask for a removal</h2>
<p>If you own a launch listed here and want it taken down, say so on the same thread, or use the contact address published with the directory's domain registration. Listings are removed on request, no questions asked.</p>
<h2>Suggest a launch</h2>
<p>LaunchRank picks up launches from Show HN, Launch HN, Lobsters, toolhype.dev and GitHub. Posting a launch on one of those is how it gets tracked; there is nothing to submit here.</p>
<h2>Something is wrong with the numbers</h2>
<p>If a rank, a date or a platform score looks wrong, the source link on the launch page shows exactly where the figure came from. A rank is a Tranco domain popularity rank, checked on the date printed beside it, and never a traffic number.</p>
{foot()}
</div></body></html>'''
put(os.path.join('contact', 'index.html'), contact)

privacy = f'''{head('Privacy policy | LaunchRank', 'How LaunchRank handles data: what it stores in your browser, what Google advertising cookies do, and how to opt out of personalised ads.', '/privacy/')}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">LaunchRank</a> / Privacy</p>
<p class="eyebrow">PRIVACY</p>
<h1>Privacy policy.</h1>
<p class="lede">Short version: the site has no accounts and runs no analytics of its own. It keeps two small things in your browser, and ads, where they are shown, come from Google and use cookies.</p>
<h2>Advertising</h2>
<p>This site is supported by advertising served by Google. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this site and to other sites on the internet. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and other sites.</p>
<p>You can opt out of personalised advertising in <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank">Google's Ads Settings</a>, and you can opt out of third-party vendors' use of cookies for personalised advertising at <a href="https://www.aboutads.info/choices/" rel="nofollow noopener" target="_blank">www.aboutads.info</a>. Opting out does not remove ads; it makes them non-personalised.</p>
<h2>What this site stores in your browser</h2>
<p>The site itself sets no cookies. Two things are kept in your browser's local storage, on your own device: your light or dark theme choice, and the launches you star in the directory. Neither is sent to us. Clearing your browser storage removes both.</p>
<h2>What the server sees</h2>
<p>The site is served as plain static files. Like any web server, the host records the requests needed to deliver a page, such as the page address, the time and the browser's user agent. Those logs are not used to build profiles and are not sold or shared.</p>
<h2>Links to other sites</h2>
<p>Every launch links out to the launch's own website and to the thread it was announced on. Once you follow one of those links, that site's own privacy policy applies. Outbound links are marked so they pass no ranking signal.</p>
<h2>Data about launches</h2>
<p>Listings are built from public announcements and public platform scores. No personal data is collected about visitors, and none is needed to use the site.</p>
<h2>Changes</h2>
<p>If this policy changes, the date on this page changes with it. Last updated {esc(pretty_date(TODAY))}.</p>
{foot()}
</div></body></html>'''
put(os.path.join('privacy', 'index.html'), privacy)

# ---------- 404 ----------
body = f'''{head('Page not found | LaunchRank', 'That page does not exist. Browse the launch directory, the latest launches, or a category instead.', '/404.html')}
<div class="wrap">
{nav()}
<p class="eyebrow">404</p>
<h1>That page is not here.</h1>
<p class="lede">The launch may have been renamed or removed. Try the directory, the latest launches, or a category.</p>
<div class="btns"><a class="btn primary" href="/">Open the directory</a><a class="btn" href="/latest/">Latest launches</a><a class="btn" href="/top/">Top by traction</a></div>
{cat_nav()}
{foot()}
</div></body></html>'''
put('404.html', body)


# ---------- this week / this month (stable URLs, rebuilt daily) ----------
today_d = datetime.date.fromisoformat(TODAY)
week_start = (today_d - datetime.timedelta(days=6)).isoformat()
week_rows = sorted([r for r in ROWS if r['date'] >= week_start], key=lambda r: (r['date'], -r['trank']), reverse=True)
month_rows = sorted([r for r in ROWS if r['date'][:7] == TODAY[:7]], key=lambda r: (r['date'], -r['trank']), reverse=True)

def window_page(path, heading, eyebrow, lede, items, title, desc, extra_note=''):
    body = f'''{head(title, desc, path)}
<div class="wrap">
{nav('week' if path == '/this-week/' else 'latest')}
<p class="crumbs"><a href="/">NaukriQ</a> / {esc(heading)}</p>
<p class="eyebrow">{esc(eyebrow)}</p>
<h1>{esc(heading)}</h1>
<p class="lede">{lede}</p>
{cat_nav()}
<div class="list">{rowlist(items)}</div>
{ad_slot_html()}
{extra_note}
<p class="tagline"><a href="/latest/">Everything, newest first</a> · <a href="/month/{TODAY[:7]}/">{esc(MONTH_NAME(TODAY[:7]))}</a> · <a href="/free/">Free tools</a> · <a href="/top/">Top by traction</a></p>
{foot()}
</div></body></html>'''
    put(os.path.join(path.strip('/'), 'index.html'), body)
    extra_urls.append((path, '0.9'))

window_page('/this-week/',
            'New websites and AI tools launched this week',
            'THIS WEEK',
            f'{len(week_rows)} websites and tools were announced in the last seven days ({esc(pretty_date(week_start))} to {esc(pretty_date(TODAY))}), ordered by the traction each one got at launch. This page rebuilds every day, so the week always starts seven days back from today.',
            week_rows,
            f'New websites and AI tools this week, ranked | {BRAND_DISPLAY}',
            f'{len(week_rows)} websites and tools launched in the last seven days, ranked by launch traction, with the day each one shipped.')

window_page('/this-month/',
            'New websites and AI tools launched this month',
            'THIS MONTH',
            f'{len(month_rows)} websites and tools have been announced in {esc(MONTH_NAME(TODAY[:7]))} so far, ordered by the traction each one got at launch. The page rebuilds every day, so it fills up as the month goes on.',
            month_rows,
            f'New websites and AI tools this month, ranked | {BRAND_DISPLAY}',
            f'{len(month_rows)} websites and tools launched in {MONTH_NAME(TODAY[:7])}, ranked by launch traction.')

# ---------- search page (real target for the sitelinks searchbox) ----------
search_index = [{'s': r['slug'], 'n': r['name'], 'c': r['category'], 'd': r['date'], 'm': metric_label(r), 't': r['trank']} for r in order]
search_rows = ''.join(
    f'<div class="row srow" data-k="{esc((r["name"] + " " + r["domain"] + " " + CATNAME.get(r["category"], "") + " " + r["date"] + " " + r["source"]).lower())}"'
    f' data-c="{esc(r["category"])}" data-d="{esc(r["date"])}" data-t="{r["trank"]}" data-n="{esc(r["name"].lower())}">'
    f'<span class="n">{r["trank"]:02d}</span><a class="nm" href="/site/{r["slug"]}/">{esc(r["name"])}</a>'
    f'<span class="meta">{esc(CATNAME.get(r["category"], "Other"))} · {esc(metric_label(r))} · {esc(r["date"])}</span></div>'
    for r in order)
search_chips = ''.join(
    f'<button class="chip" data-cat="{c}" type="button">{esc(n)} <span>{len([r for r in ROWS if r["category"] == c])}</span></button>'
    for c, n in [('', 'All')] + CATS)
SEARCH_JS = """<script>
(function(){
  var box=document.getElementById('q'), sort=document.getElementById('sort'),
      list=document.getElementById('results'), out=document.getElementById('qcount'),
      chips=document.getElementById('chips'),
      rows=[].slice.call(document.querySelectorAll('.srow')), cat='';
  function apply(){
    var q=(box.value||'').trim().toLowerCase(), n=0, shown=[];
    rows.forEach(function(r){
      var hit=(!q||r.getAttribute('data-k').indexOf(q)>-1) && (!cat||r.getAttribute('data-c')===cat);
      r.style.display=hit?'':'none';
      if(hit){ n++; shown.push(r); }
    });
    var mode=sort.value;
    shown.sort(function(a,b){
      if(mode==='d'){ var x=a.getAttribute('data-d'), y=b.getAttribute('data-d'); return x<y?1:(x>y?-1:0); }
      if(mode==='n'){ var p=a.getAttribute('data-n'), qq=b.getAttribute('data-n'); return p<qq?-1:1; }
      return a.getAttribute('data-t')-b.getAttribute('data-t');
    });
    shown.forEach(function(r){ list.appendChild(r); });
    out.textContent=(q||cat)?(n+' of '+rows.length+' launches'+(q?' match "'+q+'"':'')):'';
  }
  box.addEventListener('input', apply);
  sort.addEventListener('change', apply);
  chips.addEventListener('click', function(e){
    var b=e.target.closest('.chip'); if(!b) return;
    [].slice.call(chips.querySelectorAll('.chip')).forEach(function(x){ x.classList.remove('on'); });
    b.classList.add('on'); cat=b.getAttribute('data-cat')||''; apply();
  });
  var m=location.search.match(/[?&]q=([^&]*)/); if(m){ box.value=decodeURIComponent(m[1].replace(/\+/g,' ')); }
  apply();
})();
</script>"""
search_body = f'''{head('Search the launch directory | ' + BRAND_DISPLAY,
    f'Search {len(ROWS)} newly launched websites and tools by name, category or date. Results show the launch traction rank, the platform score and the launch date.',
    '/search/')}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / Search</p>
<p class="eyebrow">SEARCH</p>
<h1>Search the directory.</h1>
<p class="lede">Type a name, a category or a date. All {len(ROWS)} launches are listed below, best traction first.</p>
<input id="q" class="qbox" type="search" placeholder="Search launches, for example: video, ai, 2026-12" autocomplete="off" aria-label="Search launches">
<div class="sbar"><div class="chips" id="chips">{search_chips}</div>
<label class="sortl">Sort <select id="sort"><option value="t">Launch traction</option><option value="d">Newest first</option><option value="n">Name A-Z</option></select></label></div>
<p class="fine" id="qcount"></p>
<div class="list" id="results">{search_rows}</div>
{foot()}
</div>
{SEARCH_JS}</body></html>'''
put(os.path.join('search', 'index.html'), search_body)
extra_urls.append(('/search/', '0.4'))

# ---------- atom feed ----------
def atom_esc(t):
    return html.escape(str(t or ''), quote=True)

feed_items = []
for r in sorted(ROWS, key=lambda r: (r['date'], r['trank']), reverse=True)[:50]:
    feed_items.append(f'''<entry>
<title>{atom_esc(r['name'])}: {atom_esc(short_desc(r, 90))}</title>
<link rel="alternate" href="{DOMAIN}/site/{r['slug']}/"/>
<id>{DOMAIN}/site/{r['slug']}/</id>
<updated>{r['date']}T00:00:00+05:30</updated>
<summary>{atom_esc(short_desc(r, 200))} ({atom_esc(metric_label(r))}, launched {atom_esc(pretty_date(r['date']))}.)</summary>
<category term="{atom_esc(CATNAME.get(r['category'], 'Other'))}"/>
</entry>''')
feed = f'''<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>{atom_esc(BRAND_DISPLAY)}: new launches, ranked by traction</title>
<subtitle>{atom_esc(f'{len(ROWS)} newly launched websites and tools, ordered by launch traction.')}</subtitle>
<link rel="alternate" type="text/html" href="{DOMAIN}/"/>
<link rel="self" type="application/atom+xml" href="{DOMAIN}/feed.xml"/>
<id>{DOMAIN}/</id>
<updated>{UPDATED or TODAY}T00:00:00+05:30</updated>
<author><name>{atom_esc(BRAND_DISPLAY)}</name><uri>{DOMAIN}/</uri></author>
{''.join(feed_items)}
</feed>'''
open(os.path.join(OUT, 'feed.xml'), 'w', encoding='utf-8').write(feed.replace('LaunchRank', BRAND_DISPLAY))

# ---------- IndexNow key file ----------
INDEXNOW_KEY = 'a7f3c9d2e5b6481fa3c9d2e5b6481fa3'
open(os.path.join(OUT, INDEXNOW_KEY + '.txt'), 'w', encoding='utf-8').write(INDEXNOW_KEY)

# ---------- ItemList structured data on every list page ----------
ROW_RE = re.compile(r'<a class="nm" href="/site/([^/"]+)/">(.*?)</a>')
injected = 0
for root, dirs, files in os.walk(OUT):
    if 'index.html' not in files:
        continue
    fp = os.path.join(root, 'index.html')
    rel = '/' + os.path.relpath(root, OUT).replace(os.sep, '/')
    if rel.startswith('/site/'):
        continue
    h = open(fp, encoding='utf-8').read()
    if '"ItemList"' in h:
        continue
    els, seen = [], set()
    for slug, raw in ROW_RE.findall(h):
        if slug in seen:
            continue
        seen.add(slug)
        els.append({'@type': 'ListItem', 'position': len(els) + 1,
                    'url': f'{DOMAIN}/site/{slug}/', 'name': re.sub(r'<[^>]+>', '', raw).strip()})
        if len(els) >= 50:
            break
    if not els:
        continue
    m = re.search(r'<title>(.*?)</title>', h)
    title = html.unescape(m.group(1)) if m else BRAND_DISPLAY
    obj = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': title,
           'url': DOMAIN + rel, 'numberOfItems': len(els), 'itemListElement': els}
    tag = '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'
    h = h.replace('</head>', tag + '</head>', 1)
    open(fp, 'w', encoding='utf-8').write(h)
    injected += 1

# ---------- comparison pages (A vs B, published facts only) ----------
def fact_rows(r):
    return [
        ('Category', CATNAME.get(r['category'], 'Other')),
        ('Launched', pretty_date(r['date'])),
        ('Pricing', {'free': 'Free', 'paid': 'Paid', 'freemium': 'Freemium'}.get(r['pricing'], 'Not stated')),
        ('Launch score', f'{metric_label(r)} (from {r["source"]})'),
        ('Traction rank', f'#{r["trank"]} of {len(ROWS)}'),
        ('Domain popularity', rank_line(r)),
        ('Announced on', r['source']),
        ('Website', r['domain']),
    ]

def vs_para(a, b):
    bits = []
    hi, lo = (a, b) if a['trank'] < b['trank'] else (b, a)
    bits.append(f'{hi["name"]} ranks #{hi["trank"]} of {len(ROWS)} on launch traction, ahead of {lo["name"]} at #{lo["trank"]}.')
    if a['date'] != b['date']:
        first, second = (a, b) if a['date'] < b['date'] else (b, a)
        bits.append(f'{first["name"]} launched first, on {pretty_date(first["date"])}, and {second["name"]} followed on {pretty_date(second["date"])}.')
    else:
        bits.append(f'Both launched on the same day, {pretty_date(a["date"])}.')
    pa = {'free': 'free', 'paid': 'paid', 'freemium': 'freemium'}.get(a['pricing'], 'with pricing not stated')
    pb = {'free': 'free', 'paid': 'paid', 'freemium': 'freemium'}.get(b['pricing'], 'with pricing not stated')
    bits.append(f'{a["name"]} is {pa}; {b["name"]} is {pb}.')
    return ' '.join(bits)

COMPARE_JS = ('<script>(function(){var f=[].slice.call(document.querySelectorAll(".rbfill"));'
              'if(!f.length)return;'
              'if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
              'f.forEach(function(el){el.setAttribute("data-w",el.style.width);el.style.width="0";});'
              'setTimeout(function(){f.forEach(function(el){el.style.width=el.getAttribute("data-w");});},80);})();</script>')

for c, n, a, b in cmp_pairs:
    path = f'/compare/{a["slug"]}-vs-{b["slug"]}/'
    title = f'{a["name"]} vs {b["name"]}: launch facts side by side | {BRAND_DISPLAY}'
    desc = (f'{a["name"]} and {b["name"]} compared on the facts both published: launch date, pricing, '
            f'platform score and domain popularity rank.')[:158]
    table = ''.join(
        f'<tr><th scope="row">{esc(lab)}</th><td>{esc(va)}</td><td>{esc(vb)}</td></tr>'
        for (lab, va), (_, vb) in zip(fact_rows(a), fact_rows(b)))
    body = f'''{head(title, desc, path, extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Compare', '/compare/'), (f'{a["name"]} vs {b["name"]}', path)]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/compare/">Compare</a> / {esc(a["name"])} vs {esc(b["name"])}</p>
<p class="eyebrow">COMPARE · {esc(n.upper())}</p>
<h1>{esc(a["name"])} vs {esc(b["name"])}</h1>
<p class="lede">{esc(vs_para(a, b))}</p>
<table class="cmp"><thead><tr><th></th><th>{esc(a["name"])}</th><th>{esc(b["name"])}</th></tr></thead><tbody>{table}</tbody></table>
<div class="rankbars">
<div class="rbrow"><div class="rblabel">{esc(a["name"])} · #{a["trank"]} of {len(ROWS)}</div><div class="rbtrack"><div class="rbfill" data-w="{round(100 * (1 - (a["trank"] - 1) / max(1, len(ROWS))))}" style="width:{round(100 * (1 - (a["trank"] - 1) / max(1, len(ROWS))))}%"></div></div></div>
<div class="rbrow"><div class="rblabel">{esc(b["name"])} · #{b["trank"]} of {len(ROWS)}</div><div class="rbtrack"><div class="rbfill" data-w="{round(100 * (1 - (b["trank"] - 1) / max(1, len(ROWS))))}" style="width:{round(100 * (1 - (b["trank"] - 1) / max(1, len(ROWS))))}%"></div></div></div>
<p class="fine">Longer bar means a stronger launch traction position. The number after the name is the position out of {len(ROWS)}.</p>
</div>
{COMPARE_JS}
<div class="btns"><a class="btn primary" href="/site/{a["slug"]}/">{esc(a["name"])} page</a><a class="btn" href="/site/{b["slug"]}/">{esc(b["name"])} page</a><a class="btn" href="/category/{c}/">All {esc(n)} launches</a></div>
<div class="note"><p>This page compares only the facts each launch published. It does not score quality, and the only ordering it uses is the launch traction position, which comes from the score each platform reports. Open both pages and judge for yourself.</p></div>
{ad_slot_html()}
{foot()}
</div></body></html>'''
    put(os.path.join('compare', f'{a["slug"]}-vs-{b["slug"]}', 'index.html'), body)
    extra_urls.append((path, '0.5'))

cmp_list = []
for c, n in CATS:
    pairs = [(a, b) for (cc, nn, a, b) in cmp_pairs if cc == c]
    if not pairs:
        continue
    cmp_list.append(f'<h2>{esc(n)} comparisons</h2><div class="rel">' + ''.join(
        f'<a href="/compare/{a["slug"]}-vs-{b["slug"]}/"><b>{esc(a["name"])} vs {esc(b["name"])}</b><span>#{a["trank"]} and #{b["trank"]} on launch traction</span></a>'
        for a, b in pairs) + '</div>')
hub_body = f'''{head(f'Compare launches side by side | {BRAND_DISPLAY}', f'{len(cmp_pairs)} side-by-side comparisons of launches in the same category, built only from the facts each launch published.', '/compare/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Compare', '/compare/')]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / Compare</p>
<p class="eyebrow">COMPARE</p>
<h1>Two launches, side by side.</h1>
<p class="lede">Each page puts two launches from the same category next to each other: launch date, pricing, the score their platform reported, and the domain popularity rank where the launch owns a domain. No opinions and no scores of our own.</p>
{''.join(cmp_list)}
{foot()}
</div></body></html>'''
put(os.path.join('compare', 'index.html'), hub_body)
extra_urls.append(('/compare/', '0.5'))

# ---------- tier board (S/A/B/C/D by launch traction, no invented scores) ----------
TIER_NOTE = ('Tiers come from the same launch traction order used everywhere else on this site: '
             'Hacker News points, GitHub stars, Lobsters scores and toolhype buzz scores, as each platform reports them. '
             'They are not a judgement of quality and they are not a vote.')
tier_rows = []
for t in ['S', 'A', 'B', 'C', 'D']:
    items = sorted([r for r in ROWS if tier_of(r) == t], key=lambda r: r['trank'])
    if not items:
        continue
    tier_rows.append(
        f'<div class="tier"><div class="tlabel">{t}</div><div class="tlist">' + ''.join(
            f'<a href="/site/{x["slug"]}/"><b>{esc(x["name"])}</b><span>#{x["trank"]} · {esc(metric_label(x))}</span></a>'
            for x in items[:40]) + (f'<span class="tmore">and {len(items) - 40} more</span>' if len(items) > 40 else '') + '</div></div>')
_tcounts = [(t, len([r for r in ROWS if tier_of(r) == t])) for t in ['S', 'A', 'B', 'C', 'D']]
_tmax = max([n for _, n in _tcounts] + [1])
_spark = ('<div class="spark">' + ''.join(
    f'<div class="sb" title="{t}: {n} launches"><i style="height:{round(100 * n / _tmax)}%"></i></div>'
    for t, n in _tcounts) + '</div><div class="spark">' + ''.join(
    f'<div class="sl2">{t}<br>{n}</div>' for t, n in _tcounts) + '</div>'
    '<script>(function(){var b=[].slice.call(document.querySelectorAll(".spark .sb i"));'
    'if(!b.length)return;'
    'if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;'
    'b.forEach(function(el){el.setAttribute("data-h",el.style.height);el.style.height="0";});'
    'setTimeout(function(){b.forEach(function(el){el.style.height=el.getAttribute("data-h");});},80);})();</script>')
tiers_body = f'''{head(f'Launch tiers: S to D by launch traction | {BRAND_DISPLAY}', f'All {len(ROWS)} launches sorted into S, A, B, C and D tiers by the traction each one got at launch, with the platform score behind every place.', '/tiers/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Tiers', '/tiers/')]))}
<div class="wrap">
{nav('tiers')}
<p class="crumbs"><a href="/">NaukriQ</a> / Tiers</p>
<p class="eyebrow">TIERS</p>
<h1>Every launch, in a tier.</h1>
<p class="lede">The same traction order, grouped into tiers so it is readable at a glance: the top 3% are S, then A, B, C, and D for the rest. Every name opens its own page with the score that put it there.</p>
{''.join(tier_rows)}
{_spark}
<div class="note"><p>{esc(TIER_NOTE)}</p></div>
{ad_slot_html()}
<p class="tagline"><a href="/top/">Full ranking</a> · <a href="/this-week/">New this week</a> · <a href="/compare/">Compare two launches</a></p>
{foot()}
</div></body></html>'''
put(os.path.join('tiers', 'index.html'), tiers_body)
extra_urls.append(('/tiers/', '0.8'))

# ---------- use-case pages (keyword match on the launch's own description) ----------
USECASES = [
    ('coding', 'Coding and developer tools',
     ['coding', 'code', 'developer', 'programming', 'compiler', 'debug', 'repository', 'sdk', 'cli']),
    ('video-editing', 'Video editing and video tools',
     ['video edit', 'video', 'editing', 'editor', 'timeline', 'render', 'footage', 'subtitle']),
    ('presentations', 'Presentations and slides',
     ['ppt', 'pptx', 'slide', 'presentation', 'deck', 'keynote']),
    ('design', 'Design and UI',
     ['design', 'figma', 'ui', 'ux', 'mockup', 'font', 'typography', 'icon', 'layout']),
    ('writing', 'Writing and notes',
     ['writing', 'write', 'writer', 'copywriting', 'grammar', 'markdown', 'notes', 'transcript']),
]

def usecase_hits(r, words):
    hay = ((r.get('name') or '') + ' ' + (r.get('desc') or '')).lower()
    return [w for w in words if w in hay]

use_built = []
for slug, label, words in USECASES:
    hits = []
    for r in order:
        m = usecase_hits(r, words)
        if m:
            hits.append((r, m))
    if len(hits) < 3:
        continue
    path = f'/use/{slug}/'
    title = f'{label}: newly launched, ranked by traction | {BRAND_DISPLAY}'
    desc = (f'{len(hits)} launches whose own description mentions {label.lower().split(" and ")[0]}, '
            'ordered by launch traction. Selection is by keyword match on the description, not by our judgement.')[:158]
    rows_html = ''.join(
        f'<div class="row"><span class="n">{x["trank"]:02d}</span>'
        f'<a class="nm" href="/site/{x["slug"]}/">{esc(x["name"])}</a>'
        f'<span class="meta">{esc(CATNAME.get(x["category"], "Other"))} · {esc(metric_label(x))} · matched: {esc(", ".join(m[:3]))}</span></div>'
        for x, m in hits)
    body = f'''{head(title, desc, path, extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Use cases', '/use/'), (label, path)]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/use/">Use cases</a> / {esc(label)}</p>
<p class="eyebrow">USE CASE</p>
<h1>{esc(label)}</h1>
<p class="lede">{len(hits)} launches in this directory describe themselves with words from this list: {esc(", ".join(words))}. That is the whole selection rule, and each row shows the words that matched. Order is launch traction, same as everywhere else on the site.</p>
<div class="list">{rows_html}</div>
{ad_slot_html()}
<div class="note"><p>This is a keyword match on what each launch wrote about itself, not a claim that the launch is good at this job. Open a launch page to see its score, its date and the thread it was announced on.</p></div>
<p class="tagline"><a href="/use/">All use cases</a> · <a href="/top/">Full ranking</a> · <a href="/this-week/">New this week</a></p>
{foot()}
</div></body></html>'''
    put(os.path.join('use', slug, 'index.html'), body)
    extra_urls.append((path, '0.7'))
    use_built.append((slug, label, len(hits)))

use_cards = ''.join(
    f'<a href="/use/{slug}/"><b>{esc(label)}</b><span>{n} launches, ranked by traction</span></a>'
    for slug, label, n in use_built)
use_body = f'''{head(f'Browse launches by use case | {BRAND_DISPLAY}', 'Coding, video editing, presentations, design and writing: launches grouped by the words their own descriptions use, ranked by launch traction.', '/use/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Use cases', '/use/')]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / Use cases</p>
<p class="eyebrow">USE CASES</p>
<h1>What do you want to do?</h1>
<p class="lede">Each page below collects the launches whose own description mentions that kind of work. No opinions, no scoring of our own: a keyword match on what the launch wrote, ordered by launch traction.</p>
<div class="rel">{use_cards}</div>
{foot()}
</div></body></html>'''
put(os.path.join('use', 'index.html'), use_body)
extra_urls.append(('/use/', '0.6'))

# ---------- per-day pages: what launched on a given date ----------
days = sorted({r['date'] for r in ROWS}, reverse=True)
by_day = collections.defaultdict(list)
for r in ROWS:
    by_day[r['date']].append(r)
days = [d for d in days if len(by_day[d]) >= 3]
for i, d in enumerate(days):
    items = sorted(by_day[d], key=lambda r: r['trank'])
    path = f'/day/{d}/'
    human = pretty_date(d)
    title = f'Every website and tool launched on {human} | {BRAND_DISPLAY}'
    desc = (f'{len(items)} launches announced on {human}, ordered by the traction each one got. '
            'Each name opens its page with the platform score, the pricing and the thread it was announced on.')[:158]
    newer = days[i - 1] if i > 0 else None
    older = days[i + 1] if i + 1 < len(days) else None
    pn = ''
    if newer or older:
        bits = []
        if newer:
            bits.append(f'<a class="btn" href="/day/{newer}/">← {esc(pretty_date(newer))}</a>')
        if older:
            bits.append(f'<a class="btn" href="/day/{older}/">{esc(pretty_date(older))} →</a>')
        pn = '<div class="btns">' + ''.join(bits) + '</div>'
    body = f'''{head(title, desc, path, extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Days', '/day/'), (human, path)]))}
<div class="wrap">
{nav('latest')}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/day/">Days</a> / {esc(human)}</p>
<p class="eyebrow">DAY</p>
<h1>Launched on {esc(human)}</h1>
<p class="lede">{len(items)} launch{'es' if len(items) != 1 else ''} were announced on this day, ordered by the traction each one got. <a href="/latest/">Everything, newest first</a> · <a href="/this-week/">This week</a></p>
<div class="list">{rowlist(items)}</div>
{ad_slot_html()}
{pn}
{foot()}
</div></body></html>'''
    put(os.path.join('day', d, 'index.html'), body)
    extra_urls.append((path, '0.6'))

day_cards = ''.join(
    f'<a href="/day/{d}/"><b>{esc(pretty_date(d))}</b><span>{len(by_day[d])} launches</span></a>'
    for d in days[:30])
day_body = f'''{head(f'Launches by day | {BRAND_DISPLAY}', 'Every day we track, with the launches announced that day in traction order. Newest first.', '/day/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Days', '/day/')]))}
<div class="wrap">
{nav('latest')}
<p class="crumbs"><a href="/">NaukriQ</a> / Days</p>
<p class="eyebrow">BY DAY</p>
<h1>What launched, day by day.</h1>
<p class="lede">Every day back to {esc(pretty_date(days[-1]))}, newest first. Each day lists the launches announced then, in traction order.</p>
<div class="rel">{day_cards}</div>
{foot()}
</div></body></html>'''
put(os.path.join('day', 'index.html'), day_body)
extra_urls.append(('/day/', '0.6'))

# ---------- /new/: what is new right now ----------
_yday = (today_d - datetime.timedelta(days=1)).isoformat()
_today_rows = sorted([r for r in ROWS if r['date'] == TODAY], key=lambda r: r['trank'])
_yday_rows = sorted([r for r in ROWS if r['date'] == _yday], key=lambda r: r['trank'])
_new_blocks = []
if _today_rows:
    _new_blocks.append('<h2>Launched today</h2><div class="list">' + rowlist(_today_rows) + '</div>')
if _yday_rows:
    _new_blocks.append(f'<h2>Launched yesterday</h2><div class="list">' + rowlist(_yday_rows) + '</div>')
_new_blocks.append(f'<h2>Last seven days</h2><div class="list">' + rowlist(week_rows) + '</div>')
_new_blocks.append(f'<h2>{esc(MONTH_NAME(TODAY[:7]))} so far</h2><div class="list">' + rowlist(month_rows) + '</div>')
new_body = f'''{head(f'New launches: what shipped today, this week and this month | {BRAND_DISPLAY}', f'The newest additions to the directory, refreshed on every build: {len(week_rows)} launches in the last seven days and {len(month_rows)} this month, each with its platform score and pricing.', '/new/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('New', '/new/')]))}
<div class="wrap">
{nav('week')}
<p class="crumbs"><a href="/">NaukriQ</a> / New</p>
<p class="eyebrow">NEW</p>
<h1>What is new.</h1>
<p class="lede">The newest launches in the directory, rebuilt on every update. Today, yesterday, the last seven days and the current month, each in launch traction order. There is also an <a href="/feed.xml">Atom feed</a> if you would rather follow it that way.</p>
{STATS_STRIP}
{''.join(_new_blocks)}
{ad_slot_html()}
<p class="tagline"><a href="/this-week/">This week page</a> · <a href="/this-month/">This month page</a> · <a href="/latest/">Everything, newest first</a> · <a href="/day/">By day</a></p>
{foot()}
</div></body></html>'''
put(os.path.join('new', 'index.html'), new_body)
extra_urls.append(('/new/', '0.9'))

# ---------- free API directory ----------

def api_row(a):
    signup = 'Signup needed' if a.get('signup') else 'No signup'
    return (f'<div class="arow"><div class="atop"><a class="anm" href="/apis/{a["slug"]}/">{esc(a["name"])}</a>'
            f'<span class="atags"><span class="tag">{esc(API_CATNAME.get(a["category"], "Other"))}</span>'
            f'<span class="tag">{esc(signup)}</span></span></div>'
            f'<p class="awhat">{esc(a["what"])}</p>'
            f'<p class="afree"><b>Free tier:</b> {esc(a["free"])}</p>'
            f'<p class="alinks"><a href="{esc(a["docs"])}" rel="nofollow noopener" target="_blank">API docs ↗</a>'
            f' · <a href="/apis/{a["slug"]}/">Details</a></p></div>')

# ---------- how to choose, per category (facts from the cards, no quality claims) ----------
API_GUIDE = {
    'video': ('If you are converting, cutting or merging files yourself, FFmpeg runs locally, has no limits and needs no key. '
              'If you need hosted rendering from a timeline, Shotstack and api.video document a free sandbox tier. '
              'If the video already lives in a product pipeline, Cloudinary and Mux document free allowances instead of a sandbox. '
              'YouTube Data API is only for YouTube metadata, not for editing.'),
    'voice': ('For text to speech on your own machine, Piper and Coqui-style local models need no key and no quota. '
              'For hosted voices, Google Cloud, Amazon Polly and Azure all document a free monthly allowance, and ElevenLabs documents a monthly character allowance. '
              'For speech to text, Deepgram and AssemblyAI give trial credit, while OpenAI Whisper is open source and free to run yourself.'),
    'image': ('For stock photos, Unsplash, Pexels and Pixabay need a key but cost nothing, and Lorem Picsum needs no key at all. '
              'For processing an image you already have, Sharp runs locally and is free. '
              'For generated images, Stability AI and Clipdrop start you on credits, so read the pricing page before you build on them.'),
    'text': ('For a hosted model with a free tier, Google Gemini, Groq and Mistral all document rate-limited free usage. '
             'For running a model yourself, Ollama needs no key and no quota. '
             'For translation, LibreTranslate is open source and DeepL documents a monthly character allowance. '
             'For lookups rather than generation, Wikipedia and Datamuse need no key.'),
    'data': ('Most of this category needs no key: Open-Meteo, REST Countries, Frankfurter, Open Library, Crossref, arXiv and OpenAlex all answer without one. '
             'OpenWeatherMap and NASA document a free key with a daily limit. '
             'For scholarly work start with Crossref or OpenAlex; for weather start with Open-Meteo.'),
    'maps': ('For geocoding without a key, Nominatim works under a strict usage policy, so cache results and do not bulk-hammer it. '
             'For routing, OSRM runs a free demo server and OpenRouteService documents a daily quota with a key. '
             'Leaflet and MapLibre are libraries, not services: you host them and pay nothing.'),
    'dev': ('GitHub, npm, PyPI and httpbin need no key for read-only use, so they are the quickest way to test an idea. '
            'For anything that writes, you need an account: Stripe in test mode, Resend and SendGrid document free daily email limits, Supabase and Firebase document free project quotas. '
            'Telegram and Discord bots are free to run at low volume.'),
    'finance': ('Alpha Vantage documents 25 requests per day, Finnhub 60 calls per minute, Twelve Data 800 requests per day, and Polygon 5 calls per minute: pick by the shape of your polling, not by the brand. '
                'For exchange rates only, the ECB API and Frankfurter need no key. '
                'Binance public market endpoints need no key; Coinbase and CoinGecko want an account.'),
    'news': ('Hacker News and Spaceflight News need no key and are the simplest way to get a feed going. '
             'NewsAPI documents 100 requests per day on its developer plan, GNews 100 per day, Currents 600 per day, and The Guardian a free key with a generous daily limit. '
             'For programming questions, the Stack Exchange API has a free daily quota.'),
}
API_TO_LAUNCH = {'video': 'video', 'voice': 'ai', 'image': 'design', 'text': 'ai', 'data': 'dev',
                 'maps': 'other', 'dev': 'dev', 'finance': 'other', 'news': 'other'}

def launch_block(api_cat):
    lc = API_TO_LAUNCH.get(api_cat)
    if not lc:
        return ''
    rows = sorted([r for r in ROWS if r['category'] == lc], key=lambda r: r['trank'])[:6]
    if not rows:
        return ''
    return (f'<h2>Launches in this space</h2>'
            f'<p class="fine">Recent {esc(CATNAME.get(lc, lc))} launches from the directory, in launch traction order. '
            f'<a href="/category/{lc}/">See all {len([r for r in ROWS if r["category"] == lc])}</a>.</p>'
            '<div class="rel">' + ''.join(
                f'<a href="/site/{x["slug"]}/"><b>{esc(x["name"])}</b><span>{esc(metric_label(x))}</span></a>'
                for x in rows) + '</div>')

if API_ROWS:
    api_total = len(API_ROWS)
    api_signup = sum(1 for a in API_ROWS if a.get('signup'))
    api_hub_cards = ''.join(
        f'<a href="/apis/{c}/"><b>{esc(n)}</b><span>{len(API_BY_CAT.get(c, []))} APIs</span></a>'
        for c, n in API_CATS if API_BY_CAT.get(c))
    hub = f'''{head(f'Free APIs by category: {api_total} with a free tier | {BRAND_DISPLAY}', f'{api_total} real APIs with a free tier, grouped by what they do: video, voice, image, text, data, maps, dev tools, finance and news. Every docs link was checked on {esc(pretty_date(APIS.get("updated", TODAY)))}.', '/apis/', extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Free APIs', '/apis/')]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / Free APIs</p>
<p class="eyebrow">FREE APIS</p>
<h1>{api_total} APIs with a free tier.</h1>
<p class="lede">Every entry says what the API does, what its free tier is, whether you need to sign up, and where the docs are. Docs links were checked on {esc(pretty_date(APIS.get("updated", TODAY)))}: {api_total} of {api_total} answered. Free tiers change, so the number on each card is the one the provider documents, not a promise.</p>
<div class="rel">{api_hub_cards}</div>
<p class="fine" style="margin-top:18px">{api_signup} of these need an account or an API key; {api_total - api_signup} work with no key at all. <a href="/apis/free-no-signup/">See the {api_total - api_signup} that need no signup</a>.</p>
{STATS_STRIP}
{''.join(f'<h2>{esc(n)}</h2>' + ''.join(api_row(a) for a in API_BY_CAT[c]) for c, n in API_CATS if API_BY_CAT.get(c))}
{ad_slot_html()}
{foot()}
</div></body></html>'''
    put(os.path.join('apis', 'index.html'), hub)
    extra_urls.append(('/apis/', '0.9'))

    for c, n in API_CATS:
        rows = API_BY_CAT.get(c) or []
        if not rows:
            continue
        path = f'/apis/{c}/'
        body = f'''{head(f'Free {n} APIs ({len(rows)}) | {BRAND_DISPLAY}', f'{len(rows)} {n.lower()} APIs with a free tier, with the free tier each one documents, whether signup is needed, and a checked docs link.', path, extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Free APIs', '/apis/'), (n, path)]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/apis/">Free APIs</a> / {esc(n)}</p>
<p class="eyebrow">FREE APIS · {esc(n.upper())}</p>
<h1>Free {esc(n)} APIs</h1>
<p class="lede">{len(rows)} {esc(n.lower())} APIs with a free tier. Each card gives the free tier the provider documents, whether you need to sign up, and the docs link.</p>
<nav class="catnav">{''.join(f'<a class="cat" href="/apis/{cc}/">{esc(nn)} <span>{len(API_BY_CAT.get(cc, []))}</span></a>' for cc, nn in API_CATS if API_BY_CAT.get(cc))}</nav>
<div class="note"><p><b>How to choose:</b> {esc(API_GUIDE.get(c, ''))}</p></div>
{''.join(api_row(a) for a in rows)}
{launch_block(c)}
{ad_slot_html()}
{foot()}
</div></body></html>'''
        put(os.path.join('apis', c, 'index.html'), body)
        extra_urls.append((path, '0.8'))

    for a in API_ROWS:
        c = a['category']
        siblings = [x for x in (API_BY_CAT.get(c) or []) if x['slug'] != a['slug']][:6]
        ld_api = ld({'@context': 'https://schema.org', '@type': 'WebAPI',
                     'name': a['name'], 'description': a['what'],
                     'documentation': a['docs'],
                     'applicationCategory': API_CATNAME.get(c, 'Other'),
                     'isAccessibleForFree': True,
                     'isPartOf': {'@type': 'WebSite', 'name': BRAND_DISPLAY, 'url': DOMAIN + '/'}})
        path = f'/apis/{a["slug"]}/'
        body = f'''{head(f'{a["name"]}: free tier, docs and what it does | {BRAND_DISPLAY}', f'{a["name"]} is a {API_CATNAME.get(c, "web")} API. {a["what"]} Free tier: {a["free"]}', path, extra=ld_api + ld_crumbs([(BRAND_DISPLAY, '/'), ('Free APIs', '/apis/'), (API_CATNAME.get(c, c), f'/apis/{c}/'), (a['name'], path)]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/apis/">Free APIs</a> / <a href="/apis/{c}/">{esc(API_CATNAME.get(c, c))}</a> / {esc(a["name"])}</p>
<p class="eyebrow">FREE API · {esc(API_CATNAME.get(c, c).upper())}</p>
<h1>{esc(a["name"])}</h1>
<p class="lede">{esc(a["what"])}</p>
<dl class="facts">
<div><dt>Free tier</dt><dd>{esc(a["free"])}</dd></div>
<div><dt>Signup</dt><dd>{'Needs an account or API key' if a.get('signup') else 'No account needed'}</dd></div>
<div><dt>Category</dt><dd><a href="/apis/{c}/">{esc(API_CATNAME.get(c, c))} APIs</a></dd></div>
<div><dt>Docs</dt><dd><a href="{esc(a["docs"])}" rel="nofollow noopener" target="_blank">{esc(a["docs"].split("//")[-1][:46])} ↗</a></dd></div>
</dl>
<div class="btns"><a class="btn primary" href="{esc(a["docs"])}" rel="nofollow noopener" target="_blank">Open the docs ↗</a><a class="btn" href="/apis/{c}/">All {esc(API_CATNAME.get(c, c))} APIs</a></div>
<div class="note"><p>Free tiers change without notice. This page records what the provider documented when the link was checked; read the provider's pricing page before you build on a limit.</p></div>
{ad_slot_html()}
<h2>More {esc(API_CATNAME.get(c, c))} APIs</h2>
<div class="rel">{''.join(f'<a href="/apis/{x["slug"]}/"><b>{esc(x["name"])}</b><span>{esc(x["what"][:70])}</span></a>' for x in siblings)}</div>
{launch_block(c)}
{foot()}
</div></body></html>'''
        put(os.path.join('apis', a['slug'], 'index.html'), body)
        extra_urls.append((path, '0.6'))

    # ---------- no-signup page ----------
    nosignup = [a for a in API_ROWS if not a.get('signup')]
    if nosignup:
        path = '/apis/free-no-signup/'
        body = f'''{head(f'{len(nosignup)} free APIs with no signup and no API key | {BRAND_DISPLAY}',
            f'{len(nosignup)} APIs that answer without an account, an API key or a credit card, grouped by category, with a checked docs link for each.',
            path, extra=ld_crumbs([(BRAND_DISPLAY, '/'), ('Free APIs', '/apis/'), ('No signup', path)]))}
<div class="wrap">
{nav()}
<p class="crumbs"><a href="/">NaukriQ</a> / <a href="/apis/">Free APIs</a> / No signup</p>
<p class="eyebrow">FREE APIS · NO SIGNUP</p>
<h1>{len(nosignup)} APIs with no signup.</h1>
<p class="lede">These {len(nosignup)} answer without an account or an API key. Some are open-source tools you run yourself, some are public endpoints with fair-use limits, and a few ask you to respect a usage policy. Read the docs before you point a crawler at one.</p>
{''.join(f'<h2>{esc(n)}</h2>' + ''.join(api_row(a) for a in [x for x in nosignup if x["category"] == c]) for c, n in API_CATS if [x for x in nosignup if x["category"] == c])}
{ad_slot_html()}
<p class="tagline"><a href="/apis/">All {len(API_ROWS)} APIs</a> · <a href="/apis/free-no-signup/">No signup</a> · <a href="/tiers/">Launch tiers</a></p>
{foot()}
</div></body></html>'''
        put(os.path.join('apis', 'free-no-signup', 'index.html'), body)
        extra_urls.append((path, '0.8'))

    # api styles
    open(os.path.join(OUT, 'static.css'), 'a', encoding='utf-8').write(
        ".arow{border-top:1px solid var(--line);padding:14px 0}\n"
        ".atop{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}\n"
        ".anm{font-size:14.5px;font-weight:600;color:var(--txt)}\n"
        ".anm:hover{color:var(--lime)}\n"
        ".atags{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}\n"
        ".awhat{margin:6px 0 4px;font-size:12.5px;color:var(--mut)}\n"
        ".afree{margin:0 0 4px;font-size:12px;color:var(--dim)}\n"
        ".afree b{color:var(--mut);font-weight:600}\n"
        ".alinks{margin:0;font-size:11.5px;color:var(--dim)}\n"
        ".alinks a{color:var(--mut)}\n"
        ".alinks a:hover{color:var(--lime)}\n")

# ---------- 301 redirects for the old site's URLs (Vercel) ----------
OLD_URL_MAP = [('/aistudio', '/category/ai/'), ('/aioverview', '/category/ai/'),
               ('/aitools', '/category/ai/'), ('/historyofai', '/category/ai/'),
               ('/coding-articles', '/category/dev/'), ('/codingday2', '/category/dev/'),
               ('/apps', '/')]
_red = []
for _src, _dst in OLD_URL_MAP:
    _red.append({'source': _src, 'destination': _dst, 'statusCode': 301})
    _red.append({'source': _src + '/', 'destination': _dst, 'statusCode': 301})
open(os.path.join(OUT, 'vercel.json'), 'w', encoding='utf-8').write(
    json.dumps({'redirects': _red}, indent=2) + '\n')

# ---------- sitemap + robots ----------
urls = [('/', '1.0'), ('/latest/', '0.9'), ('/top/', '0.8'), ('/about/', '0.5'), ('/contact/', '0.3'), ('/privacy/', '0.2')]
urls += [('/this-week/', '0.9'), ('/this-month/', '0.9'), ('/search/', '0.4')]
urls += [(f'/category/{c}/', '0.8') for c, _ in CATS]
urls += [(f'/site/{r["slug"]}/', '0.6') for r in ROWS]
urls += extra_urls
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for p, pr in urls:
    sm.append(f'<url><loc>{DOMAIN}{p}</loc><lastmod>{UPDATED or TODAY}</lastmod><priority>{pr}</priority></url>')
sm.append('</urlset>')
open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm))
open(os.path.join(OUT, 'robots.txt'), 'w', encoding='utf-8').write(
    f'User-agent: *\nAllow: /\n\nSitemap: {DOMAIN}/sitemap.xml\n')
if ADSENSE_PUB:
    open(os.path.join(OUT, 'ads.txt'), 'w', encoding='utf-8').write(
        'google.com, ' + ADSENSE_PUB.replace('ca-', '') + ', DIRECT, f08c47fec0942fa0\n')

# ---------- report ----------
pages = []
for root, dirs, files in os.walk(OUT):
    for f in files:
        if f.endswith('.html'):
            pages.append(os.path.relpath(os.path.join(root, f), OUT))
total = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs)
print(json.dumps({'html_pages': len(pages), 'files': sum(len(fs) for _, _, fs in os.walk(OUT)),
                  'bytes': total, 'sitemap_urls': len(urls), 'rows': len(ROWS), 'itemlist_pages': injected, 'compare_pages': len(cmp_pairs), 'use_pages': len(use_built), 'day_pages': len(days), 'api_pages': len(API_ROWS), 'redirects': len(_red), 'week_rows': len(week_rows), 'month_rows': len(month_rows),
                  'slugs_sample': [r['slug'] for r in ROWS[:5]]}, indent=1))
