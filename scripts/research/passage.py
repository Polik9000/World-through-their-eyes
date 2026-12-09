#!/usr/bin/env python3
"""Fetch a passage from a Perseus canonical-literature TEI edition so a claim can be checked against the actual text.

  python3 -I scripts/research/passage.py urn:cts:greekLit:tlg0016.tlg001.perseus-eng2 2.44 4.36
  python3 -I scripts/research/passage.py urn:cts:latinLit:phi0978.phi001.perseus-eng1 4.27 --grep Scandinavia

Source repositories (CC BY-SA unless the file header says otherwise):
  https://github.com/PerseusDL/canonical-greekLit , https://github.com/PerseusDL/canonical-latinLit
Only the standard library is used. Downloaded editions are cached in .cache/research/ (git-ignored).
Output is for READING during verification: it strips Perseus' automatic place annotations but not the translators' notes,
so the reader must not mistake a footnote for the ancient author's words (see docs/SOURCE_VERIFICATION_GUIDE.md).
"""
import html, pathlib, re, sys, urllib.request, xml.etree.ElementTree as ET

CACHE = pathlib.Path(__file__).resolve().parents[2] / ".cache" / "research"
NS = {"t": "http://www.tei-c.org/ns/1.0"}

def fetch(urn: str) -> pathlib.Path:
    m = re.fullmatch(r"urn:cts:(greekLit|latinLit):(\w+)\.(\w+)\.([\w-]+)", urn)
    if not m:
        sys.exit("expected urn:cts:<greekLit|latinLit>:<group>.<work>.<version>")
    corpus, group, work, ver = m.groups()
    CACHE.mkdir(parents=True, exist_ok=True)
    dest = CACHE / f"{group}.{work}.{ver}.xml"
    if not dest.exists():
        url = f"https://raw.githubusercontent.com/PerseusDL/canonical-{corpus}/master/data/{group}/{work}/{group}.{work}.{ver}.xml"
        req = urllib.request.Request(url, headers={"User-Agent": "world-through-their-eyes-research/0.1"})
        dest.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return dest

def parse(path: pathlib.Path):
    raw = path.read_text(encoding="utf8")
    raw = re.sub(r"&(\w+);", lambda m: m.group(0) if m.group(1) in ("amp", "lt", "gt", "quot", "apos") else html.unescape(m.group(0)), raw)
    return ET.fromstring(raw.encode("utf8"))

def text(e) -> str:
    t = re.sub(r"\s+", " ", "".join(e.itertext())).strip()
    return re.sub(r"\+?\S* ?\[[-0-9., ]+\] \([^)]*\)(?:, [A-Z][^,.;:()]*)+ ?[A-Z]?\w* ?", "", t)  # drop Perseus place annotations

def divs(e):
    return [c for c in e if c.tag.split("}")[-1] in ("div", "div1", "div2", "div3")]

def descend(root, refs):
    body = next(e for e in root.iter() if e.tag.split("}")[-1] == "body")
    cur = body
    while len(divs(cur)) == 1 and divs(cur)[0].get("n") not in refs[:1]:
        cur = divs(cur)[0]
    for r in refs:
        nxt = [d for d in divs(cur) if d.get("n") == r]
        if not nxt:
            return None
        cur = nxt[0]
    return cur

def main():
    args = sys.argv[1:]
    if len(args) < 2:
        sys.exit(__doc__)
    urn, rest = args[0], args[1:]
    grep = None
    if "--grep" in rest:
        i = rest.index("--grep"); grep = re.compile(rest[i + 1]); rest = rest[:i] + rest[i + 2:]
    root = parse(fetch(urn))
    for ref in rest:
        e = descend(root, ref.split("."))
        print(f"== {urn} {ref}")
        if e is None:
            print("   NOT FOUND (check the edition's own numbering, which may differ from the Latin/Greek section numbers)"); continue
        t = text(e)
        if grep:
            for m in grep.finditer(t):
                print("  ...", t[max(0, m.start() - 200): m.end() + 300])
        else:
            print(t[:3000])

if __name__ == "__main__":
    main()
