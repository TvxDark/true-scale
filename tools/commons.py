import sys, json, urllib.request, urllib.parse, os, re
UA = {"User-Agent": "space-video-research/1.0 (educational)"}
out = sys.argv[1]; n = int(sys.argv[2]); terms = sys.argv[3:]
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
for q in terms:
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(dict(action="query", format="json", generator="search", gsrsearch=q + " filetype:bitmap", gsrnamespace=6, gsrlimit=n, prop="imageinfo", iiprop="url", iiurlwidth=900))
    import time; time.sleep(6)
    try: d = json.loads(get(u))
    except Exception as e: print("ERR", q, e); continue
    pages = sorted(d.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    for i, p in enumerate(pages):
        ii = p["imageinfo"][0]; tu = ii.get("thumburl") or ii["url"]
        fn = os.path.join(out, re.sub(r"\W+", "_", q)[:30] + f"_{i}.jpg")
        time.sleep(4)
        try: open(fn, "wb").write(get(tu)); print(fn, "|", p["title"])
        except Exception as e: print("ERR", p["title"], e)
