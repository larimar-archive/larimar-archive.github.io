#!/usr/bin/env python3
"""Audit SVG infographics in real headless Chromium for text overlaps, clipping, and box overflow.

Usage:
  python3 scripts/audit_svgs.py                         # audit all public/images/infographics/*.svg
  python3 scripts/audit_svgs.py path/to/a.svg ...       # audit specific SVGs
  python3 scripts/audit_svgs.py --render-dir /tmp/out   # save PNG screenshots of flagged (or all with --render-all)
"""
import argparse
import glob
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

JS_AUDIT = r"""
() => {
  const svg = document.querySelector('svg');
  if (!svg) return { error: 'No <svg> root' };
  const s = svg.getBoundingClientRect();
  const texts = Array.from(svg.querySelectorAll('text')).map((el, idx) => {
    const r = el.getBoundingClientRect();
    const txt = (el.textContent || '').trim().replace(/\s+/g, ' ');
    return {
      idx,
      txt,
      l: r.left - s.left,
      t: r.top - s.top,
      r: r.right - s.left,
      b: r.bottom - s.top,
      w: r.width,
      h: r.height,
    };
  }).filter(t => t.txt.length > 0 && t.w > 0 && t.h > 0);

  const overlaps = [];
  const clipped = [];
  const overflows = [];

  for (const t of texts) {
    if (t.l < 2 || t.r > s.width - 2 || t.t < 2 || t.b > s.height - 2) {
      clipped.push({
        txt: t.txt,
        box: [Math.round(t.l), Math.round(t.t), Math.round(t.r), Math.round(t.b)],
        svgSize: [Math.round(s.width), Math.round(s.height)],
      });
    }
  }

  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i];
      const b = texts[j];
      const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (ox > 1 && oy > 1) {
        overlaps.push({
          a: a.txt,
          b: b.txt,
          ox: Math.round(ox),
          oy: Math.round(oy),
        });
      }
    }
  }

  // Check card column right overflow (ignore tiny nodes inside circles)
  const circles = Array.from(svg.querySelectorAll('circle')).map(el => {
    const r = el.getBoundingClientRect();
    return { cx: (r.left + r.right) / 2 - s.left, cy: (r.top + r.bottom) / 2 - s.top, rad: r.width / 2 };
  }).filter(c => c.rad >= 8 && c.rad <= 40);

  const inSmallCircle = (t) => {
    const tcx = (t.l + t.r) / 2, tcy = (t.t + t.b) / 2;
    return circles.some(c => Math.hypot(tcx - c.cx, tcy - c.cy) <= c.rad + 2);
  };

  const pills = Array.from(svg.querySelectorAll('rect')).map(el => {
    const r = el.getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, w: r.width, h: r.height };
  }).filter(rc => rc.w >= 40 && rc.w < s.width - 60 && rc.h >= 18 && rc.h <= 48);

  const cards = Array.from(svg.querySelectorAll('rect')).map(el => {
    const r = el.getBoundingClientRect();
    return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, w: r.width, h: r.height };
  }).filter(rc => rc.w >= 160 && rc.w <= 480 && rc.h >= 90);

  for (const t of texts) {
    if (inSmallCircle(t)) continue;
    const tcx = (t.l + t.r) / 2, tcy = (t.t + t.b) / 2;
    for (const rc of pills) {
      if (tcx >= rc.l && tcx <= rc.r && tcy >= rc.t && tcy <= rc.b) {
        if (t.l < rc.l - 2 || t.r > rc.r + 2) {
          overflows.push(`PILL: "${t.txt}" [${Math.round(t.l)},${Math.round(t.r)}] vs [${Math.round(rc.l)},${Math.round(rc.r)}]`);
        }
      }
    }
    const matches = cards.filter(rc => t.l >= rc.l - 2 && t.l <= rc.r - 20 && tcy >= rc.t && tcy <= rc.b);
    if (matches.length) {
      matches.sort((a, b) => a.w - b.w);
      const rc = matches[0];
      if (t.r > rc.r + 3) {
        overflows.push(`CARD: "${t.txt}" right=${Math.round(t.r)} > ${Math.round(rc.r)}`);
      }
    }
  }

  return {
    svgSize: [Math.round(s.width), Math.round(s.height)],
    textCount: texts.length,
    overlaps,
    clipped,
    overflows,
  };
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='*')
    ap.add_argument('--render-dir', default='')
    ap.add_argument('--render-all', action='store_true')
    ap.add_argument('--json-out', default='')
    args = ap.parse_args()

    files = args.files if args.files else sorted(glob.glob('public/images/infographics/*.svg'))
    if not files:
        print('No SVG files found.')
        return 0

    if args.render_dir:
        os.makedirs(args.render_dir, exist_ok=True)

    issues = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,
            args=['--no-sandbox', '--disable-gpu'],
        )
        page = browser.new_page(viewport={'width': 1200, 'height': 1400})

        for f in files:
            svg_raw = Path(f).read_text(encoding='utf-8')
            html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
              body {{ margin: 0; padding: 0; background: #0b1120; }}
              svg {{ display: block; }}
            </style></head><body>{svg_raw}</body></html>"""
            page.set_content(html, wait_until='load')
            res = page.evaluate(JS_AUDIT)
            has_issue = bool(res.get('error') or res.get('overlaps') or res.get('clipped') or res.get('overflows'))
            if has_issue:
                issues.append({'file': f, **res})
                print(
                    f'ISSUE: {f} | overlaps={len(res.get("overlaps", []))} '
                    f'clipped={len(res.get("clipped", []))} overflows={len(res.get("overflows", []))}'
                )
                for ov in res.get('overlaps', []):
                    print(f'   OV({ov["ox"]}x{ov["oy"]}): "{ov["a"]}" <-> "{ov["b"]}"')
                for cl in res.get('clipped', []):
                    print(f'   CLIP: "{cl["txt"]}" box={cl["box"]} svg={cl["svgSize"]}')
                for of in res.get('overflows', []):
                    print(f'   OVERFLOW: {of}')
            if args.render_dir and (args.render_all or has_issue):
                out_png = os.path.join(args.render_dir, Path(f).stem + '.png')
                page.locator('svg').first.screenshot(path=out_png)
        browser.close()

    print(f'\nAudited {len(files)} SVGs -> {len(issues)} with layout issues.')
    if args.json_out:
        Path(args.json_out).write_text(json.dumps(issues, ensure_ascii=False, indent=2), encoding='utf-8')
    return 1 if issues else 0


if __name__ == '__main__':
    sys.exit(main())
