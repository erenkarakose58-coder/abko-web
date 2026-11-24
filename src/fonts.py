# Self-hosts the site fonts: reads fonts/google.css (downloaded Google Fonts stylesheet),
# downloads the latin + latin-ext woff2 files into fonts/ and writes css/fonts.css.
# Run:  python src/fonts.py
import os, re, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
src = open(os.path.join(ROOT, "fonts", "google.css"), encoding="utf-8").read()

blocks = re.findall(r"/\* ([a-z-]+) \*/\s*(@font-face\s*\{.*?\})", src, flags=re.S)
out = []
files = {}
for subset, block in blocks:
    if subset not in ("latin", "latin-ext"):
        continue
    url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
    family = re.search(r"font-family:\s*'([^']+)'", block).group(1)
    style = re.search(r"font-style:\s*(\w+)", block).group(1)
    name = "%s-%s-%s.woff2" % (family.lower().replace(" ", "-"), style, subset)
    if url not in files:
        files[url] = name
        dst = os.path.join(ROOT, "fonts", name)
        if not os.path.exists(dst):
            urllib.request.urlretrieve(url, dst)
    out.append(block.replace(url, "/fonts/" + files[url]))

# variable fonts repeat the same file once per weight; keep one block per file with a weight range
seen = {}
for b in out:
    f = re.search(r"/fonts/([^)]+)\)", b).group(1)
    w = int(re.search(r"font-weight:\s*(\d+)", b).group(1))
    if f in seen:
        seen[f][1].append(w)
    else:
        seen[f] = [b, [w]]
css = []
for f, (b, ws) in seen.items():
    if len(ws) > 1:
        b = re.sub(r"font-weight:\s*\d+", "font-weight: %d %d" % (min(ws), max(ws)), b)
    css.append(b)
open(os.path.join(ROOT, "css", "fonts.css"), "w", encoding="utf-8", newline="\n").write("\n".join(css) + "\n")
print("font files:", sorted(set(files.values())))
print("total KB:", sum(os.path.getsize(os.path.join(ROOT, "fonts", n)) for n in set(files.values())) // 1024)
