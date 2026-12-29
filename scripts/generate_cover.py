#!/usr/bin/env python3
"""
Larimar Archive — Automatic Webzine Cover Generator (1280x720)
Works on both Windows (local) and Linux (Antigravity Cloud VM).

Features:
- Enforces STRICT ZERO-REUSE for cover backdrop artwork via
  scripts/cover-backdrops/used_backdrops.json (tracked by SHA-256 content hash
  and relative source path). Any attempt to reuse an already-used official
  backdrop OR a previously drawn illustration exits with code 2.
- Accepts a fresh unused official/generated image (--source <path_or_url>)
  OR selects an UNUSED backdrop from scripts/cover-backdrops/<game>/.
- Outputs crisp 1280x720 JPEG when Pillow + Korean TTF font are available.
- Automatically falls back to a self-contained 1280x720 SVG (with embedded
  base64 photo + crisp system Korean typography) when Pillow or Korean TTF
  fonts are missing in minimal Linux cloud containers — ZERO tofu boxes!
"""

import argparse
import base64
import datetime
import hashlib
import html
import io
import json
import os
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKDROPS_DIR = ROOT / "scripts" / "cover-backdrops"
LEDGER_PATH = BACKDROPS_DIR / "used_backdrops.json"

W, H = 1280, 720

GAME_DEFAULTS = {
    "mabinogi-mobile": {
        "credit": "© NEXON · Larimar Archive",
        "accent": "#38bdf8",
        "label": "MABINOGI MOBILE",
        "palettes": [
            ("#38bdf8", "#0c223d"),
            ("#22d3ee", "#0b2738"),
            ("#60a5fa", "#101f3d"),
            ("#f472b6", "#2a122c"),
            ("#34d399", "#0a2824"),
            ("#f87171", "#2c1118"),
        ],
    },
    "lostark": {
        "credit": "© Smilegate RPG · Larimar Archive",
        "accent": "#60a5fa",
        "label": "LOST ARK",
        "palettes": [
            ("#60a5fa", "#0d1b36"),
            ("#fbbf24", "#261b0a"),
            ("#a78bfa", "#1c1336"),
            ("#34d399", "#0b2622"),
            ("#f87171", "#2b1016"),
            ("#38bdf8", "#0b2238"),
        ],
    },
}

KOREAN_FONT_CANDIDATES = [
    # Windows
    r"C:\Windows\Fonts\malgunbd.ttf",
    r"C:\Windows\Fonts\malgun.ttf",
    r"C:\Windows\Fonts\NanumGothicBold.ttf",
    # Linux (Ubuntu / Debian / Fedora / Alpine / Cloud VM)
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansKR-Bold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumBarunGothicBold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumSquareB.ttf",
    "/usr/share/fonts/truetype/unfonts-core/UnDotumBold.ttf",
    # Bundled optional font inside repo
    str(ROOT / "scripts" / "fonts" / "NotoSansKR-Bold.ttf"),
]

KOREAN_FONT_REGULAR_CANDIDATES = [
    r"C:\Windows\Fonts\malgun.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc",
    "/usr/share/fonts/truetype/noto/NotoSansKR-Regular.ttf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
    "/usr/share/fonts/truetype/unfonts-core/UnDotum.ttf",
]


def hex_to_rgb(hex_color: str):
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def find_font(candidates):
    for p in candidates:
        if os.path.isfile(p):
            return p
    return None


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def normalize_source_label(source: str) -> str:
    if source.startswith("http://") or source.startswith("https://"):
        return source
    p = Path(source)
    try:
        resolved = p.resolve()
        return resolved.relative_to(ROOT).as_posix()
    except Exception:
        return f"external/{p.name}"


def load_ledger() -> dict:
    if LEDGER_PATH.is_file():
        try:
            data = json.loads(LEDGER_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("entries"), list):
                return data
        except Exception:
            pass
    return {"version": 1, "entries": []}


def save_ledger(ledger: dict):
    LEDGER_PATH.parent.mkdir(parents=True, exist_ok=True)
    LEDGER_PATH.write_text(
        json.dumps(ledger, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def find_reuse_conflict(
    ledger: dict,
    img_sha: str,
    norm_source: str,
    target_cover: str,
) -> dict | None:
    for entry in ledger.get("entries", []):
        same_hash = bool(img_sha and entry.get("sha256") == img_sha)
        same_src = bool(norm_source and entry.get("source") == norm_source)
        if same_hash or same_src:
            if entry.get("cover") != target_cover:
                return entry
    return None


def record_ledger_entry(
    ledger: dict,
    img_sha: str,
    norm_source: str,
    target_cover: str,
    game: str,
):
    now_iso = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    entries = ledger.setdefault("entries", [])
    for entry in entries:
        if entry.get("cover") == target_cover:
            entry["sha256"] = img_sha
            entry["source"] = norm_source
            entry["game"] = game
            entry["recorded_at"] = now_iso
            save_ledger(ledger)
            return
    entries.append(
        {
            "sha256": img_sha,
            "source": norm_source,
            "cover": target_cover,
            "game": game,
            "recorded_at": now_iso,
        }
    )
    save_ledger(ledger)


def pick_unused_backdrop(
    game: str,
    backdrop_arg: str,
    seed_text: str,
    ledger: dict,
    target_cover: str,
) -> Path | None:
    game_dir = BACKDROPS_DIR / game
    if not game_dir.is_dir():
        return None
    all_files = sorted(
        p for p in game_dir.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}
    )
    if not all_files:
        return None

    unused_files: list[Path] = []
    for f in all_files:
        norm = normalize_source_label(str(f))
        h = sha256_bytes(f.read_bytes())
        if find_reuse_conflict(ledger, h, norm, target_cover) is None:
            unused_files.append(f)

    if not unused_files:
        return None

    if backdrop_arg and backdrop_arg != "auto":
        for f in unused_files:
            if f.stem == backdrop_arg or f.name == backdrop_arg:
                return f
        for f in unused_files:
            if backdrop_arg.lower() in f.stem.lower():
                return f
        return None

    lower = seed_text.lower()
    keyword_map = {
        "mabinogi-mobile": [
            (["겨울", "스노우", "눈", "축제", "winter", "snow", "festival", "christmas"], "winter-snowman"),
            (["의상", "양털", "생활", "제작", "요리", "채집", "craft", "life", "wool"], "life-sheep"),
            (["쿠폰", "온타임", "출석", "선물", "이벤트", "coupon", "event"], "cozy-cat"),
            (["크라테야", "레이드", "보스", "krataea", "raid", "boss"], "krataea-raid"),
            (["어비스", "던전", "룬다", "abyss", "dungeon", "runda"], "abyss-dungeon"),
            (["룬", "각인", "신화", "고대", "승급", "rune", "mythic", "ancient"], "rune-magic"),
            (["숙제", "루틴", "주간", "일일", "routine", "daily", "weekly"], "erin-routine"),
            (["시즌", "패치", "업데이트", "글란", "season", "patch", "update"], "glan-snow"),
        ],
        "lostark": [
            (["디렉터", "편지", "긴급", "패치", "카제로스", "심연", "director", "hotfix", "patch"], "kazeros-abyss"),
            (["트레이서", "스킬", "빌드", "직업", "tracer", "build", "class"], "tracer-night"),
            (["쿠폰", "윈터", "이벤트", "겨울", "winter", "coupon", "event"], "winter-festival"),
            (["세이크리아", "2부", "복귀", "신규", "part2", "returning", "sacria"], "part2-sacria"),
            (["재련", "슬롯", "장비", "강화", "보석", "honing", "forge", "gear"], "forge-orig"),
            (["레이드", "어비스", "가디언", "던전", "raid", "citadel"], "citadel-orig"),
        ],
    }
    for keywords, stem in keyword_map.get(game, []):
        if any(k in lower for k in keywords):
            for f in unused_files:
                if f.stem == stem:
                    return f
    digest = int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest(), 16)
    return unused_files[digest % len(unused_files)]


def load_source_bytes(source: str) -> bytes:
    if source.startswith("http://") or source.startswith("https://"):
        req = urllib.request.Request(
            source,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) LarimarArchive/1.0"
            },
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.read()
    return Path(source).read_bytes()


def render_jpg_with_pillow(
    img_bytes: bytes,
    out_path: Path,
    title: str,
    badge: str,
    subtitle: str,
    credit: str,
    accent_hex: str,
    crop_spec: str | None,
    bold_font_path: str,
    reg_font_path: str,
    variant: str = "web",
):
    from PIL import Image, ImageDraw, ImageEnhance, ImageFont

    img = Image.open(io.BytesIO(img_bytes)).convert("RGB")
    iw, ih = img.size

    if crop_spec:
        rx, ry, rw, rh = [float(x) for x in crop_spec.split(",")]
        cx, cy = int(round(iw * rx)), int(round(ih * ry))
        cw, ch = int(round(iw * rw)), int(round(ih * rh))
    else:
        cx, cy, cw, ch = 0, 0, iw, ih

    target_aspect = W / H
    region_aspect = cw / ch
    if region_aspect > target_aspect:
        new_w = int(round(ch * target_aspect))
        cx += (cw - new_w) // 2
        cw = new_w
    else:
        new_h = int(round(cw / target_aspect))
        cy += (ch - new_h) // 4  # slight upward bias for faces/subjects
        ch = new_h

    cx = max(0, min(cx, iw - 1))
    cy = max(0, min(cy, ih - 1))
    cw = max(1, min(cw, iw - cx))
    ch = max(1, min(ch, ih - cy))

    canvas = img.crop((cx, cy, cx + cw, cy + ch)).resize((W, H), Image.Resampling.LANCZOS)

    # Subtle webzine retouch: crisp contrast & color lift
    canvas = ImageEnhance.Contrast(canvas).enhance(1.09)
    canvas = ImageEnhance.Color(canvas).enhance(1.07)
    canvas = ImageEnhance.Sharpness(canvas).enhance(1.12)

    canvas = canvas.convert("RGBA")
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    ar, ag, ab = hex_to_rgb(accent_hex)

    if variant == "og":
        # Clean X/SNS share variant: single bold Korean title raised safely above X bottom bar (~146px clearance)
        grad_start = 320
        for y in range(grad_start, H):
            t = (y - grad_start) / (H - grad_start)
            alpha = int(round(215 * (t ** 1.45)))
            draw.line([(0, y), (W, y)], fill=(6, 18, 34, alpha))

        draw.rectangle([0, H - 5, W, H], fill=(ar, ag, ab, 255))

        title_size = 46 if len(title) <= 18 else (42 if len(title) <= 24 else 36)
        title_font = ImageFont.truetype(bold_font_path, title_size)
        tb = draw.textbbox((0, 0), title, font=title_font)
        th = tb[3] - tb[1]
        title_y = 574 - th - tb[1]

        for ox, oy, sa in ((0, 3, 185), (2, 4, 130), (0, 1, 140)):
            draw.text((48 + ox, title_y + oy), title, font=title_font, fill=(4, 10, 22, sa))
        draw.text((48, title_y), title, font=title_font, fill=(255, 255, 255, 255))
    else:
        # Full rich webzine cover for blog cards & article hero
        grad_start = 240
        for y in range(grad_start, H):
            t = (y - grad_start) / (H - grad_start)
            alpha = int(round(238 * (t ** 1.35)))
            draw.line([(0, y), (W, y)], fill=(6, 18, 34, alpha))

        for y in range(0, 96):
            t = 1.0 - (y / 96.0)
            alpha = int(round(90 * (t ** 1.5)))
            draw.line([(0, y), (W, y)], fill=(6, 18, 34, alpha))

        draw.rectangle([0, H - 6, W, H], fill=(ar, ag, ab, 255))

        # Top-left Larimar Archive brand chip
        brand_font = ImageFont.truetype(bold_font_path, 15)
        brand_text = "LARIMAR ARCHIVE"
        bb = draw.textbbox((0, 0), brand_text, font=brand_font)
        bw = bb[2] - bb[0]
        bx1 = 48
        draw.rounded_rectangle(
            [bx1, 26, bx1 + bw + 28, 56],
            radius=15,
            fill=(10, 26, 48, 185),
            outline=(ar, ag, ab, 170),
            width=1,
        )
        draw.text((bx1 + 14, 32), brand_text, font=brand_font, fill=(224, 242, 254, 240))

        # Badge pill
        badge_font = ImageFont.truetype(bold_font_path, 16)
        badge_y = 532 if subtitle else 556
        bg_box = draw.textbbox((0, 0), badge, font=badge_font)
        badge_w = bg_box[2] - bg_box[0]
        draw.rounded_rectangle(
            [48, badge_y, 48 + badge_w + 28, badge_y + 34],
            radius=8,
            fill=(10, 26, 48, 225),
            outline=(ar, ag, ab, 255),
            width=2,
        )
        draw.text((62, badge_y + 7), badge, font=badge_font, fill=(ar, ag, ab, 255))

        # Bold Korean Title
        title_size = 44 if len(title) <= 20 else (38 if len(title) <= 26 else 34)
        title_font = ImageFont.truetype(bold_font_path, title_size)
        title_y = badge_y + 44
        draw.text((50, title_y + 2), title, font=title_font, fill=(0, 0, 0, 200))
        draw.text((48, title_y), title, font=title_font, fill=(255, 255, 255, 255))

        # Optional subtitle line
        if subtitle:
            sub_font = ImageFont.truetype(reg_font_path, 20)
            sub_y = title_y + title_size + 14
            draw.text((50, sub_y + 1), subtitle, font=sub_font, fill=(0, 0, 0, 180))
            draw.text((48, sub_y), subtitle, font=sub_font, fill=(203, 224, 245, 245))

        # Copyright credit bottom-right
        cred_font = ImageFont.truetype(reg_font_path, 14)
        cb = draw.textbbox((0, 0), credit, font=cred_font)
        cw_txt = cb[2] - cb[0]
        draw.text((W - cw_txt - 34, H - 36), credit, font=cred_font, fill=(203, 224, 245, 195))

    out_img = Image.alpha_composite(canvas, overlay).convert("RGB")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_img.save(out_path, format="JPEG", quality=92 if variant == "og" else 90, optimize=True)


def render_svg_cover(
    img_bytes: bytes | None,
    img_mime: str,
    out_path: Path,
    title: str,
    badge: str,
    subtitle: str,
    credit: str,
    accent_hex: str,
    bg_hex: str,
    variant: str = "web",
):
    safe_title = html.escape(title)
    safe_badge = html.escape(badge)
    safe_sub = html.escape(subtitle)
    safe_credit = html.escape(credit)

    if img_bytes:
        b64 = base64.b64encode(img_bytes).decode("ascii")
        bg_layer = (
            f'<image href="data:{img_mime};base64,{b64}" x="0" y="0" width="1280" height="720" '
            f'preserveAspectRatio="xMidYMid slice" />'
        )
    else:
        bg_layer = f"""
  <rect width="1280" height="720" fill="url(#fallbackBg)"/>
  <circle cx="1040" cy="180" r="280" fill="{accent_hex}" opacity="0.14"/>
  <circle cx="220" cy="540" r="320" fill="{accent_hex}" opacity="0.10"/>
  <path d="M0 460 Q 420 350 860 440 T 1280 390 L1280 720 L0 720 Z" fill="{accent_hex}" opacity="0.08"/>
"""

    if variant == "og":
        title_size = 46 if len(title) <= 18 else (42 if len(title) <= 24 else 36)
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="{safe_title}">
  <defs>
    <linearGradient id="fallbackBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071527"/>
      <stop offset="55%" stop-color="{bg_hex}"/>
      <stop offset="100%" stop-color="#091d36"/>
    </linearGradient>
    <linearGradient id="scrim" x1="0" y1="0.44" x2="0" y2="1">
      <stop offset="0%" stop-color="#061222" stop-opacity="0"/>
      <stop offset="55%" stop-color="#061222" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="#061222" stop-opacity="0.86"/>
    </linearGradient>
    <filter id="txtShadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.78"/>
    </filter>
  </defs>
  {bg_layer}
  <rect x="0" y="320" width="1280" height="400" fill="url(#scrim)"/>
  <rect x="0" y="715" width="1280" height="5" fill="{accent_hex}"/>
  <text x="48" y="568" fill="#ffffff" font-size="{title_size}" font-weight="800" filter="url(#txtShadow)" font-family="'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif">{safe_title}</text>
</svg>
"""
    else:
        title_size = 44 if len(title) <= 20 else (38 if len(title) <= 26 else 33)
        badge_w = max(140, int(len(badge) * 11.5) + 34)
        badge_y = 528 if subtitle else 552
        title_y = badge_y + 84
        sub_y = title_y + 36
        sub_svg = (
            f'  <text x="48" y="{sub_y}" fill="#cbe0f5" font-size="21" font-weight="500" '
            f'font-family="\'Pretendard\', \'Noto Sans KR\', \'Malgun Gothic\', sans-serif">{safe_sub}</text>'
            if subtitle
            else ""
        )
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="{safe_title}">
  <defs>
    <linearGradient id="fallbackBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071527"/>
      <stop offset="55%" stop-color="{bg_hex}"/>
      <stop offset="100%" stop-color="#091d36"/>
    </linearGradient>
    <linearGradient id="scrim" x1="0" y1="0.33" x2="0" y2="1">
      <stop offset="0%" stop-color="#061222" stop-opacity="0"/>
      <stop offset="55%" stop-color="#061222" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#061222" stop-opacity="0.93"/>
    </linearGradient>
    <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#061222" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="#061222" stop-opacity="0"/>
    </linearGradient>
    <filter id="txtShadow" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000000" flood-opacity="0.72"/>
    </filter>
  </defs>
  {bg_layer}
  <rect x="0" y="0" width="1280" height="100" fill="url(#topScrim)"/>
  <rect x="0" y="220" width="1280" height="500" fill="url(#scrim)"/>
  <rect x="0" y="714" width="1280" height="6" fill="{accent_hex}"/>

  <rect x="48" y="26" width="164" height="30" rx="15" fill="#0a1a30" fill-opacity="0.74" stroke="{accent_hex}" stroke-opacity="0.7"/>
  <text x="130" y="46" text-anchor="middle" fill="#e0f2fe" font-size="14" font-weight="700" letter-spacing="0.8" font-family="'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif">LARIMAR ARCHIVE</text>

  <rect x="48" y="{badge_y}" width="{badge_w}" height="34" rx="8" fill="#0a1a30" fill-opacity="0.88" stroke="{accent_hex}" stroke-width="2"/>
  <text x="64" y="{badge_y + 23}" fill="{accent_hex}" font-size="16" font-weight="800" letter-spacing="0.6" font-family="'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif">{safe_badge}</text>

  <text x="48" y="{title_y}" fill="#ffffff" font-size="{title_size}" font-weight="800" filter="url(#txtShadow)" font-family="'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif">{safe_title}</text>
{sub_svg}
  <text x="1246" y="694" text-anchor="end" fill="#cbe0f5" fill-opacity="0.82" font-size="14" font-family="'Pretendard', 'Noto Sans KR', 'Malgun Gothic', sans-serif">{safe_credit}</text>
</svg>
"""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(svg, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(
        description="Generate a 1280x720 Larimar Archive webzine cover (strict zero-reuse enforced)."
    )
    parser.add_argument("--game", required=True, choices=["mabinogi-mobile", "lostark"])
    parser.add_argument("--title", required=True, help="Short bold Korean title for the cover (10~22 chars)")
    parser.add_argument("--badge", required=True, help="Short uppercase badge text, e.g. 'WINTER FESTIVAL'")
    parser.add_argument("--subtitle", default="", help="Optional short Korean subtitle")
    parser.add_argument("--out", required=True, help="Output file path under public/images/covers/ (.jpg or .svg)")
    parser.add_argument("--source", default="", help="Local path or URL to a fresh UNUSED official/generated image")
    parser.add_argument("--backdrop", default="auto", help="Unused backdrop stem under scripts/cover-backdrops/<game>/ or 'auto'")
    parser.add_argument("--crop", default="", help="Optional rx,ry,rw,rh fractional crop (e.g. 0.40,0,0.48,1)")
    parser.add_argument("--accent", default="auto", help="Accent hex color (e.g. #38bdf8) or 'auto'")
    parser.add_argument("--credit", default="auto", help="Copyright credit text or 'auto'")
    parser.add_argument(
        "--original-art",
        action="store_true",
        help="Use 'Larimar Archive Illustration' credit for freshly drawn original cover artwork",
    )
    parser.add_argument(
        "--force-reuse",
        action="store_true",
        help="Emergency override to bypass the zero-reuse backdrop ledger (NOT recommended)",
    )
    args = parser.parse_args()

    out_path = Path(args.out)
    if not out_path.is_absolute():
        out_path = ROOT / out_path

    try:
        target_rel_cover = "/" + out_path.relative_to(ROOT / "public").as_posix()
    except ValueError:
        target_rel_cover = out_path.as_posix()

    cfg = GAME_DEFAULTS[args.game]
    palettes = cfg["palettes"]
    digest = int(hashlib.sha256(f"{args.title}|{args.badge}".encode("utf-8")).hexdigest(), 16)
    auto_accent, bg_hex = palettes[digest % len(palettes)]
    accent_hex = auto_accent if args.accent == "auto" else args.accent
    if args.credit != "auto":
        credit = args.credit
    elif args.original_art:
        credit = "Larimar Archive Illustration"
    else:
        credit = cfg["credit"]

    ledger = load_ledger()

    img_bytes = None
    img_mime = "image/jpeg"
    used_source = None

    if args.source:
        try:
            img_bytes = load_source_bytes(args.source)
            used_source = args.source
            if args.source.lower().endswith(".png"):
                img_mime = "image/png"
            elif args.source.lower().endswith(".webp"):
                img_mime = "image/webp"
        except Exception as exc:
            print(
                f"ERROR: Failed to load --source ({args.source}): {exc}. "
                "Provide a valid unused local image or generate a fresh unique artwork via generate_image.",
                file=sys.stderr,
            )
            sys.exit(2)

    if img_bytes is None:
        bp = pick_unused_backdrop(
            args.game,
            args.backdrop,
            f"{args.title} {args.badge} {args.subtitle}",
            ledger,
            target_rel_cover,
        )
        if bp is None:
            print(
                f"ERROR: No unused preset backdrops remain in scripts/cover-backdrops/{args.game}/! "
                "Zero-reuse policy blocks recycling previous images. "
                "Provide a brand-new unused official image or draw a brand-new unique illustration via generate_image and pass it via --source.",
                file=sys.stderr,
            )
            sys.exit(2)
        img_bytes = bp.read_bytes()
        used_source = str(bp)
        img_mime = "image/png" if bp.suffix.lower() == ".png" else "image/jpeg"

    img_sha = sha256_bytes(img_bytes)
    norm_source = normalize_source_label(used_source or "")

    if not args.force_reuse:
        conflict = find_reuse_conflict(ledger, img_sha, norm_source, target_rel_cover)
        if conflict is not None:
            print(
                f"ERROR: Backdrop reuse blocked! This image (source='{norm_source}', sha256={img_sha[:12]}...) "
                f"was ALREADY used for '{conflict.get('cover')}'. "
                "Zero-reuse policy forbids reusing official OR previously generated illustrations. "
                "Generate a brand-new unique artwork via generate_image or supply a new unused image via --source.",
                file=sys.stderr,
            )
            sys.exit(2)

    # Check if Pillow + Korean TTF font are available for crisp JPEG rendering
    can_render_jpg = False
    bold_font = find_font(KOREAN_FONT_CANDIDATES)
    reg_font = find_font(KOREAN_FONT_REGULAR_CANDIDATES) or bold_font
    if img_bytes is not None and bold_font is not None and out_path.suffix.lower() in {".jpg", ".jpeg"}:
        try:
            import PIL  # noqa: F401
            can_render_jpg = True
        except ImportError:
            can_render_jpg = False

    og_out_path = None
    if out_path.parent.name == "covers":
        og_out_path = out_path.parent.parent / "covers-og" / out_path.name

    if can_render_jpg:
        render_jpg_with_pillow(
            img_bytes=img_bytes,
            out_path=out_path,
            title=args.title,
            badge=args.badge,
            subtitle=args.subtitle,
            credit=credit,
            accent_hex=accent_hex,
            crop_spec=args.crop or None,
            bold_font_path=bold_font,
            reg_font_path=reg_font,
            variant="web",
        )
        final_path = out_path
        if og_out_path is not None:
            render_jpg_with_pillow(
                img_bytes=img_bytes,
                out_path=og_out_path,
                title=args.title,
                badge=args.badge,
                subtitle=args.subtitle,
                credit=credit,
                accent_hex=accent_hex,
                crop_spec=args.crop or None,
                bold_font_path=bold_font,
                reg_font_path=reg_font,
                variant="og",
            )
    else:
        # Automatic zero-tofu SVG fallback when Pillow or Korean fonts are absent
        final_path = out_path.with_suffix(".svg")
        render_svg_cover(
            img_bytes=img_bytes,
            img_mime=img_mime,
            out_path=final_path,
            title=args.title,
            badge=args.badge,
            subtitle=args.subtitle,
            credit=credit,
            accent_hex=accent_hex,
            bg_hex=bg_hex,
            variant="web",
        )
        if og_out_path is not None:
            og_out_path = og_out_path.with_suffix(".svg")
            render_svg_cover(
                img_bytes=img_bytes,
                img_mime=img_mime,
                out_path=og_out_path,
                title=args.title,
                badge=args.badge,
                subtitle=args.subtitle,
                credit=credit,
                accent_hex=accent_hex,
                bg_hex=bg_hex,
                variant="og",
            )

    rel_public = "/" + final_path.relative_to(ROOT / "public").as_posix()
    record_ledger_entry(ledger, img_sha, norm_source, rel_public, args.game)

    print(f"GENERATED_COVER: {rel_public}")
    if og_out_path is not None and og_out_path.exists():
        rel_og = "/" + og_out_path.relative_to(ROOT / "public").as_posix()
        print(f"GENERATED_OG_COVER: {rel_og}")
    if used_source:
        print(f"SOURCE_BACKDROP: {norm_source}")
    print(f"BACKDROP_SHA256: {img_sha[:16]}")


if __name__ == "__main__":
    main()
