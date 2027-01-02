#!/usr/bin/env python3
"""공식 이미지 두 장으로 'A vs B' 대결 구도 커버 배경(1600x900)을 만듭니다.

사용: python3 scripts/compose_versus.py --left a.png --left-name 이름 --left-tag 설명 --left-color "#f5c451" \
        --right b.png --right-name 이름 --right-tag 설명 --right-color "#5aa9ff" --out 배경.jpg
완성된 배경은 generate_cover.py 의 --backdrop/--source 로 넘깁니다. 아래쪽 1/4은 제목 자리라 비워 둡니다.
"""
import argparse
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from generate_cover import KOREAN_FONT_CANDIDATES, find_font

W, H, K = 1600, 900, 2


def font(size):
    return ImageFont.truetype(find_font(KOREAN_FONT_CANDIDATES), size)


def cover(img, w, h):
    r = max(w / img.width, h / img.height)
    img = img.resize((round(img.width * r), round(img.height * r)), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 3
    return img.crop((x, y, x + w, y + h))


def card(img, color, name, tag, angle):
    w, h, b, r = 390 * K, 548 * K, 7 * K, 22 * K
    face = cover(img, w, h).filter(ImageFilter.UnsharpMask(3 * K, 70, 2))
    shade = Image.new("L", (1, h))
    for y in range(h):
        shade.putpixel((0, y), int(max(0, (y / h - 0.62) / 0.38) ** 0.8 * 235))
    face.paste(Image.new("RGB", (w, h), "#070c18"), mask=shade.resize((w, h)))
    d = ImageDraw.Draw(face)
    d.text((w / 2, h - 92 * K), name, font=font(50 * K), fill="#ffffff", anchor="mm")
    d.text((w / 2, h - 40 * K), tag, font=font(27 * K), fill=color, anchor="mm")
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    out = Image.new("RGBA", (w, h))
    out.paste(face, mask=mask)
    ImageDraw.Draw(out).rounded_rectangle((b // 2, b // 2, w - 1 - b // 2, h - 1 - b // 2), r, outline=color, width=b)
    out = out.rotate(angle, Image.BICUBIC, expand=True)
    return out.resize((out.width // K, out.height // K), Image.LANCZOS)


def put(canvas, img, cx, cy, color):
    x, y = cx - img.width // 2, cy - img.height // 2
    glow = Image.new("RGBA", canvas.size)
    glow.paste(Image.new("RGBA", img.size, color), (x, y), img.getchannel("A"))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(26)))
    canvas.alpha_composite(img, (x, y))


def main():
    p = argparse.ArgumentParser()
    for s in ("left", "right"):
        for o in ("", "-name", "-tag", "-color"):
            p.add_argument(f"--{s}{o}", required=True)
    p.add_argument("--out", required=True)
    a = p.parse_args()
    left, right = Image.open(a.left).convert("RGB"), Image.open(a.right).convert("RGB")

    def back(img, color):
        img = ImageEnhance.Brightness(cover(img, W, H).filter(ImageFilter.GaussianBlur(22))).enhance(0.5)
        return Image.blend(img, Image.new("RGB", (W, H), color), 0.2)

    split = Image.new("L", (W * K, H * K), 0)
    ImageDraw.Draw(split).polygon([(0, 0), (890 * K, 0), (710 * K, H * K), (0, H * K)], fill=255)
    c = Image.composite(back(left, a.left_color), back(right, a.right_color), split.resize((W, H), Image.LANCZOS)).convert("RGBA")
    for width, blur in ((26, 14), (5, 0)):
        line = Image.new("RGBA", (W, H))
        ImageDraw.Draw(line).line([(890, 0), (710, H)], fill="#ffffff", width=width)
        c.alpha_composite(line.filter(ImageFilter.GaussianBlur(blur)) if blur else line)
    put(c, card(left, a.left_color, a.left_name, a.left_tag, 3), 500, 322, a.left_color)
    put(c, card(right, a.right_color, a.right_name, a.right_tag, -3), 1110, 322, a.right_color)
    vs = Image.new("RGBA", (W, H))
    ImageDraw.Draw(vs).text((805, 322), "VS", font=font(170), fill="#ffffff", anchor="mm", stroke_width=12, stroke_fill="#0a1020")
    halo = Image.new("RGBA", (W, H))
    halo.paste(Image.new("RGBA", (W, H), "#ffd977"), mask=vs.getchannel("A"))
    c.alpha_composite(halo.filter(ImageFilter.GaussianBlur(24)))
    c.alpha_composite(vs)
    c.convert("RGB").save(a.out, quality=94)


if __name__ == "__main__":
    main()
