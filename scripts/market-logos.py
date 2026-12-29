#!/usr/bin/env python3
"""Market logos of Trade / Markets as our own light files (29.12).

The exchange's pictures weigh up to 3 MB each and come without a cache lifetime, so every start of the app asked for
them again and letters were on screen first. This writes frontend/public/assets/markets/c/* (vector up to 4 KB, else
WebP 144 px; p-* = company pictures drawn with padding) and the list MK_SET in grom-perps-discover.js.
Markets not in the list still take the exchange's picture. Run by hand when many new markets were listed:
  python3 scripts/market-logos.py       (needs rsvg-convert, Pillow with WebP)
"""
import concurrent.futures as cf, hashlib, io, json, os, re, subprocess, sys, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frontend', 'public')
JS = os.path.join(ROOT, 'grom-perps-discover.js')
OUT = os.path.join(ROOT, 'assets', 'markets', 'c')
HL = 'https://app.hyperliquid.xyz/coins/'
FMP = 'https://financialmodelingprep.com/image-stock/'
SIZE = 144
# Drawn wrongly by rsvg-convert: these files were made in a browser and are kept as they are.
HAND = {'USUAL'}


def get(url, data=None):
    req = urllib.request.Request(url, data, {'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (GROM logos)'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.read(), (r.headers.get('Content-Type') or '')
    except Exception:
        return None, ''


def info(body):
    b, _ = get('https://api.hyperliquid.xyz/info', json.dumps(body).encode())
    return json.loads(b)


def coins():
    out = []
    for d in [''] + [x['name'] for x in info({'type': 'perpDexs'}) if x]:
        out += [u['name'] for u in info({'type': 'meta', 'dex': d})['universe'] if not u.get('isDelisted')]
    return out


def rules():
    """The same sources in the same order as logoSrcs() in grom-perps-discover.js."""
    s = open(JS, encoding='utf8').read()
    cg = re.search(r"CG_IMG = '([^']+)'", s).group(1)
    extra = {k: cg + v for k, v in re.findall(r"'([A-Z0-9:]+)': CG_IMG \+ '([^']+)'", s)}
    extra.update({k: HL + v for k, v in re.findall(r"'([A-Z0-9:]+)': HL_ICO \+ '([^']+)'", s)})
    own = set(re.findall(r"'([A-Z0-9:]+)': MK_ICO", s))
    alias = dict(re.findall(r"([A-Z0-9]+): '([^']+)'", re.search(r"TF_ALIAS_X = \{(.*?)\}", s, re.S).group(1)))
    page = open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()
    alias = {**dict(re.findall(r"([A-Z0-9]+): '([^']+)'", re.search(r"GROM_TF_ALIAS = \{(.*?)\}", page, re.S).group(1))), **alias}
    badge = set(re.findall(r"^\s+'?([A-Z0-9]+)'?: \{ svg|'([0-9]+Y)': t\(", s, re.M))
    return extra, own, alias, {a or b for a, b in badge}


def sources(coin, extra, alias):
    dex, _, base = coin.rpartition(':')
    dex = dex.lower()
    out = [extra[coin.upper()]] if coin.upper() in extra else []
    if dex:
        out.append(HL + dex + ':' + base + '.svg')
        if dex != 'xyz':
            out.append(HL + 'xyz:' + base + '.svg')
    out.append(HL + base + '.svg')
    if re.match(r'^[kK][A-Z0-9]{3,}$', base):
        out.append(HL + base[1:].upper() + '.svg')
    if dex and base.upper() in alias:
        out.append(FMP + urllib.parse.quote(alias[base.upper()]) + '.png')
    return out


def picture(coin, extra, alias):
    for u in sources(coin, extra, alias):
        b, ct = get(u)
        if not b or 'html' in ct:
            continue
        svg = b'<svg' in b[:3000]
        try:
            if svg and len(b) <= 4096 and not re.search(rb'<script|<image|<foreignObject|\son\w+=|(?:href|src)\s*=\s*["\']\s*http', b, re.I):
                return 'svg', b, u
            if svg:
                b = subprocess.run(['rsvg-convert', '--unlimited', '-w', str(SIZE * 2), '-h', str(SIZE * 2), '-a'], input=b, capture_output=True, check=True).stdout
            im = Image.open(io.BytesIO(b)).convert('RGBA')
            im.thumbnail((SIZE, SIZE), Image.LANCZOS)
            if not im.getchannel('A').getbbox():
                continue
            o = io.BytesIO()
            im.save(o, 'WEBP', quality=88, method=6)
            return ('p' if u.startswith(FMP) else 'webp'), o.getvalue(), u
        except Exception as e:
            print('skip', coin, u, str(e)[:80], file=sys.stderr)
    return None


def company(coin):
    """No picture on the exchange: the company logo of our stock logo route; white marks get the dark badge."""
    b, _ = get('https://grom.exchange/api/market/stocks/logo/' + urllib.parse.quote(coin.rpartition(':')[2].upper()) + '.png')
    if not b:
        return None
    im = Image.open(io.BytesIO(b)).convert('RGBA')
    im.thumbnail((SIZE, SIZE), Image.LANCZOS)
    px = [p for p in im.getdata() if p[3] > 48]
    if len(px) < 40:
        return None
    lum = sum(0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b, _ in px) / len(px)
    o = io.BytesIO()
    im.save(o, 'WEBP', quality=90, method=6)
    return 'p', o.getvalue(), len(px) / (im.width * im.height) < 0.92 and lum > 212


def main():
    extra, own, alias, badge = rules()
    todo = [c for c in coins() if c.upper() not in own and c.rpartition(':')[2].upper() not in badge]
    os.makedirs(OUT, exist_ok=True)
    with cf.ThreadPoolExecutor(12) as ex:
        res = list(ex.map(lambda c: (c, picture(c, extra, alias)), todo))
    vector = set(re.findall(r'\b([A-Z0-9]+): [gm]\(', open(os.path.join(ROOT, 'index.html'), encoding='utf8').read().split('var GROM_TF_ICON', 1)[1].split('})();', 1)[0]))
    res = [(c, r or (company(c) if ':' in c and c.rpartition(':')[2].upper() not in vector else None)) for c, r in res]
    names, total, keep, dark = {'svg': [], 'webp': [], 'p': []}, 0, set(), []
    for c, r in sorted(res, key=lambda x: x[0].upper()):
        if not r:
            continue
        kind, b, dk = r
        if dk is True:
            dark.append(c.upper())
        if c.upper() in HAND and kind == 'webp':
            b = open(os.path.join(OUT, c.upper() + '.webp'), 'rb').read()
        f = ('p-' if kind == 'p' else '') + c.upper().replace(':', '_') + ('.svg' if kind == 'svg' else '.webp')
        open(os.path.join(OUT, f), 'wb').write(b)
        keep.add(f)
        names[kind].append(c.upper())
        total += len(b)
    for f in os.listdir(OUT):
        if f not in keep:
            os.remove(os.path.join(OUT, f))
    ver = hashlib.sha1(b''.join(open(os.path.join(OUT, f), 'rb').read() for f in sorted(keep))).hexdigest()[:8]
    s = open(JS, encoding='utf8').read()
    # own: no picture on the exchange, the company logo comes from our stock logo route (asked first, no failed requests).
    none = ' '.join(sorted(c.upper() for c, r in res if not r and ':' in c))
    new = "var MK_SET = { v: '%s', svg: '%s', webp: '%s', p: '%s', own: '%s', dk: '%s' };" % (ver, *(' '.join(names[k]) for k in ('svg', 'webp', 'p')), none, ' '.join(dark))
    s, n = re.subn(r"var MK_SET = \{.*?\};", lambda _: new, s, count=1)
    assert n == 1, 'MK_SET not found'
    open(JS, 'w', encoding='utf8').write(s)
    print(len(keep), 'files', total // 1024, 'KB; without a picture:', ' '.join(c for c, r in res if not r))


main()
