#!/usr/bin/env python3
"""공식 사이트에 지금 걸려 있는 일러스트를 받아, 저장소에 없는 새 그림만 골라 줍니다.

사용: python3 scripts/fetch_official_art.py --game <lostark|mabinogi-mobile> --out <임시 폴더> [--page <공식 페이지 URL> ...]
출력된 파일을 눈으로 확인한 뒤 generate_cover.py 의 --source 로 넘깁니다.
"""
import argparse, hashlib, html, io, json, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image

ROOT = Path(__file__).resolve().parent / "cover-backdrops"
MABI = "https://mabinogimobile.nexon.com/en/"
LOA = "https://lostark.game.onstove.com/"
PAGES = {
    "lostark": [LOA + p for p in ("Main", "News/Event/Now", "News/Notice/List", "News/Update/List")],
    "mabinogi-mobile": [MABI + p for p in ("Main", "Media/Image", "Info/World", "Info/Story", "Info/Character")],
}
IMAGE_HOSTS = {
    "lostark": {"cdn-lostark.game.onstove.com"},
    "mabinogi-mobile": {"lwi.nexon.com", "dszw1qtcnsa5e.cloudfront.net"},
}
PAGE_HOSTS = {"lostark.game.onstove.com", "cdn-lostark.game.onstove.com", "mabinogimobile.nexon.com", "lwres.nexon.com"}
IMG = re.compile(r"""(?:https?:)?//[^"'()\s<>\\]+\.(?:png|jpe?g|webp)""", re.I)


def curl(url, *extra):
    return subprocess.run(["curl", "-sL", "-m", "25", *extra, "--", url], capture_output=True).stdout


def https(url):
    return "https:" + re.sub(r"^https?:", "", html.unescape(url))


def fingerprint(img):
    return img.convert("L").resize((24, 14)).tobytes()


def distance(a, b):
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def mabi_gallery():
    """이미지 갤러리의 원본 주소(목록에는 작은 미리보기만 있음)."""
    base = MABI + "Media/Image"
    with tempfile.TemporaryDirectory() as tmp:
        jar = f"{tmp}/jar"
        text = curl(base, "-c", jar).decode("utf-8", "replace")
        text += curl(base + "?pageno=2&blockStartNo=1&blockStartKey=253402300799,9223372036854775807", "-b", jar).decode("utf-8", "replace")

        def original(thread):
            raw = curl(MABI + "Media/image/GetThread", "-b", jar, "-H", "X-Requested-With: XMLHttpRequest", "--form-string", f"id={thread}")
            try:
                return IMG.findall(json.loads(raw)["ResultObject"]["thread"]["content"])
            except (ValueError, KeyError, TypeError):
                return []

        with ThreadPoolExecutor(6) as pool:
            return [u for found in pool.map(original, sorted(set(re.findall(r'data-threadid="(\d+)"', text)))) for u in found]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", required=True, choices=PAGES)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--page", action="append", default=[], help="추가로 살펴볼 공식 페이지(공지·업데이트 특집 등)")
    a = ap.parse_args()
    for p in a.page:
        if urlsplit(p).hostname not in PAGE_HOSTS:
            ap.error(f"공식 주소가 아닙니다: {p}")
    a.out.mkdir(parents=True, exist_ok=True)

    with ThreadPoolExecutor(8) as pool:
        pages = [b.decode("utf-8", "replace") for b in pool.map(curl, PAGES[a.game] + a.page)]
        css = {https(u) for t in pages for u in re.findall(r"""(?:https?:)?//[^"'\s<>]+\.css[^"'\s<>]*""", t)}
        pages += [b.decode("utf-8", "replace") for b in pool.map(curl, [u for u in css if urlsplit(u).hostname in PAGE_HOSTS])]
        urls = {https(u) for t in pages for u in IMG.findall(t)}
        if a.game == "mabinogi-mobile":
            urls |= {https(u) for u in mabi_gallery()}
        urls = sorted(u for u in urls if urlsplit(u).hostname in IMAGE_HOSTS[a.game])
        blobs = list(pool.map(curl, urls))

    stored = {p.name: fingerprint(Image.open(p)) for p in (ROOT / a.game).iterdir() if p.suffix.lower() in {".jpg", ".png", ".webp"}}
    kept, known = [], 0
    for url, blob in zip(urls, blobs):
        try:
            art = Image.open(io.BytesIO(blob)).convert("RGBA")
            img = Image.new("RGB", art.size)
            img.paste(art, mask=art.getchannel("A"))
        except Exception:
            continue
        if img.width < 1100 or img.height < 500 or not 1.5 <= img.width / img.height <= 2.5:
            continue
        mark = fingerprint(img)
        if any(distance(mark, s) < 4 for s in [*stored.values(), *kept]):
            known += 1
            continue
        kept.append(mark)
        name = a.out / f"{hashlib.sha256(blob).hexdigest()[:12]}.jpg"
        img.save(name, quality=95)
        print(f"{name}\t{img.width}x{img.height}\t{url}")
    print(f"공식 이미지 {len(urls)}개 확인, 새 그림 {len(kept)}장, 이미 있는 그림 {known}장")


if __name__ == "__main__":
    main()
