#!/usr/bin/env python3
"""
Standardized WhatsApp / Open Graph product share card generator (1200x630 progressive JPG).
Automatically discovers active brands from DATA_FILES in scripts/build-pdp.js and outputs
assets/og-urun/<slug>.jpg (< 300 KB, opaque #FFFFFF studio canvas, zero alpha).
"""
import argparse
import json
import os
import re
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BUILD_PDP_JS = os.path.join(ROOT, "scripts", "build-pdp.js")
OUT_DIR = os.path.join(ROOT, "assets", "og-urun")
FONT_PATH = "/System/Library/Fonts/HelveticaNeue.ttc"

S = 2  # 2x supersampling -> 2400x1260 downsampled to 1200x630
W, H = 1200 * S, 630 * S
MAX_BYTES = 240 * 1024  # Well below WhatsApp's 300 KB hard cap


def parse_hex_color(hex_str, fallback=(30, 36, 43)):
    if not hex_str:
        return fallback
    h = str(hex_str).strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    if len(h) != 6:
        return fallback
    try:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return fallback


def discover_data_files():
    src = open(BUILD_PDP_JS, "r", encoding="utf-8").read()
    m = re.search(r"const\s+DATA_FILES\s*=\s*\[([\s\S]*?)\];", src)
    if not m:
        raise RuntimeError("Could not parse DATA_FILES from scripts/build-pdp.js")
    return re.findall(r'"([^"]+\.json)"', m.group(1))


def draw_tracked_text(draw, xy, text, font, fill, tracking_px=0.0, anchor_x="left"):
    widths = [draw.textlength(ch, font=font) for ch in text]
    total_w = sum(widths) + tracking_px * max(0, len(text) - 1)
    x, y = xy
    if anchor_x == "center":
        x -= total_w / 2.0
    elif anchor_x == "right":
        x -= total_w
    cx = x
    for i, ch in enumerate(text):
        draw.text((cx, y), ch, font=font, fill=fill)
        cx += widths[i] + tracking_px
    return total_w


def load_brand_logo(logo_rel):
    if not logo_rel:
        return None
    full = os.path.join(ROOT, logo_rel.lstrip("/"))
    if not os.path.exists(full):
        return None
    im = Image.open(full).convert("RGBA")
    alpha = im.split()[-1]
    bb = alpha.point(lambda a: 255 if a > 8 else 0).getbbox()
    if bb:
        im = im.crop(bb)
    max_w = 136 * S
    max_h = 48 * S
    scale = min(max_w / max(1, im.width), max_h / max(1, im.height))
    nw = max(1, int(round(im.width * scale)))
    nh = max(1, int(round(im.height * scale)))
    return im.resize((nw, nh), Image.LANCZOS)


def prepare_packshot(img_path):
    """
    Returns (prepared_rgba_or_rgb, is_framed_scene).
    - Transparent cutouts: cropped tightly preserving soft shadows (alpha > 4).
    - White-bg opaque photos: cropped to non-white content (< 248) with 4px breathing pad.
    - Non-white opaque scene photos: kept intact and marked is_framed_scene=True.
    """
    raw = Image.open(img_path)
    has_alpha = raw.mode in ("RGBA", "LA") or (
        raw.mode == "P" and "transparency" in raw.info
    )
    if has_alpha:
        im = raw.convert("RGBA")
        alpha = im.split()[-1]
        bb = alpha.point(lambda a: 255 if a > 4 else 0).getbbox()
        if bb:
            im = im.crop(bb)
        return im, False

    rgb = raw.convert("RGB")
    w, h = rgb.size
    corners = [
        rgb.getpixel((0, 0)),
        rgb.getpixel((w - 1, 0)),
        rgb.getpixel((0, h - 1)),
        rgb.getpixel((w - 1, h - 1)),
    ]
    is_white_bg = all(min(c) >= 245 for c in corners)
    if is_white_bg:
        white_bg = Image.new("RGB", (w, h), (255, 255, 255))
        diff = ImageChops.difference(rgb, white_bg).convert("L")
        bb = diff.point(lambda v: 255 if v > 7 else 0).getbbox()
        if bb:
            pad = 4
            x0 = max(0, bb[0] - pad)
            y0 = max(0, bb[1] - pad)
            x1 = min(w, bb[2] + pad)
            y1 = min(h, bb[3] + pad)
            rgb = rgb.crop((x0, y0, x1, y1))
        return rgb, False

    return rgb, True


def render_pdp_card(img_path, out_path, accent_rgb, brand_logo, fonts):
    f_wordmark, f_foot_l, f_foot_r = fonts

    im = Image.new("RGB", (W, H), (255, 255, 255))
    draw = ImageDraw.Draw(im)

    # Top 6px brand architectural accent bar
    draw.rectangle([(0, 0), (W, 6 * S)], fill=accent_rgb)

    # Inset architectural border frame (matches brand landing & home OG cards)
    m = 32 * S
    frame_rgb = (226, 224, 219)
    draw.rectangle([(m, m), (W - m, H - m)], outline=frame_rgb, width=1 * S)

    # Top identity strip: Pervan Regular (top-left) + official brand logo (top-right)
    pad_x = 60 * S
    header_cy = 74 * S
    ink = (20, 25, 31)
    muted = (96, 104, 114)

    p_bbox = draw.textbbox((0, 0), "Pervan", font=f_wordmark)
    p_vis_h = p_bbox[3] - p_bbox[1]
    pervan_y = header_cy - (p_vis_h / 2.0) - p_bbox[1]
    draw_tracked_text(
        draw,
        (pad_x, pervan_y),
        "Pervan",
        f_wordmark,
        ink,
        tracking_px=-0.9 * S,
        anchor_x="left",
    )

    if brand_logo is not None:
        lx = int(round(W - pad_x - brand_logo.width))
        ly = int(round(header_cy - brand_logo.height / 2.0))
        im.paste(brand_logo, (lx, ly), brand_logo)

    # Center studio hero stage for product packshot
    pack, is_framed_scene = prepare_packshot(img_path)
    pw, ph = pack.size

    # Available box in 1x coordinates: 820 x 418 (leaves clean air around top & bottom strips)
    max_w_1x = 800.0 if not is_framed_scene else 760.0
    max_h_1x = 416.0 if not is_framed_scene else 396.0
    # Cap upscaling on small 320px sources so labels stay crisp
    max_upscale = 1.68
    scale_1x = min(max_w_1x / max(1, pw), max_h_1x / max(1, ph), max_upscale)

    target_w = max(1, int(round(pw * scale_1x * S)))
    target_h = max(1, int(round(ph * scale_1x * S)))
    resized = pack.resize((target_w, target_h), Image.LANCZOS)

    if scale_1x > 1.15:
        if resized.mode == "RGBA":
            rgb_part = resized.convert("RGB").filter(
                ImageFilter.UnsharpMask(radius=0.8 * S, percent=40, threshold=3)
            )
            r, g, b = rgb_part.split()
            a = resized.split()[-1]
            resized = Image.merge("RGBA", (r, g, b, a))
        else:
            resized = resized.filter(
                ImageFilter.UnsharpMask(radius=0.8 * S, percent=40, threshold=3)
            )

    stage_cy = 324 * S
    px = int(round((W - target_w) / 2.0))
    py = int(round(stage_cy - target_h / 2.0))

    if resized.mode == "RGBA":
        im.paste(resized, (px, py), resized)
    else:
        im.paste(resized, (px, py))
        if is_framed_scene:
            draw.rectangle(
                [(px, py), (px + target_w - 1, py + target_h - 1)],
                outline=frame_rgb,
                width=1 * S,
            )

    # Subtle bottom metadata strip (zero bullets, zero duplicate title text)
    foot_y = H - 72 * S
    draw_tracked_text(
        draw,
        (pad_x, foot_y + 2 * S),
        "BALÇOVA & URLA, İZMİR",
        f_foot_l,
        muted,
        tracking_px=2.0 * S,
        anchor_x="left",
    )
    draw_tracked_text(
        draw,
        (W - pad_x, foot_y),
        "pervanyapi.com",
        f_foot_r,
        ink,
        tracking_px=-0.2 * S,
        anchor_x="right",
    )

    final = im.resize((1200, 630), Image.LANCZOS)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    for q in (88, 82, 75, 68):
        final.save(out_path, "JPEG", quality=q, optimize=True, progressive=True)
        sz = os.path.getsize(out_path)
        if sz <= MAX_BYTES:
            return sz
    return os.path.getsize(out_path)


def main():
    parser = argparse.ArgumentParser(description="Generate standardized 1200x630 PDP OG JPG cards.")
    parser.add_argument("catalogs", nargs="*", help="Optional catalog JSON paths (defaults to DATA_FILES in build-pdp.js)")
    parser.add_argument("--force", action="store_true", help="Regenerate all cards even if up-to-date")
    args = parser.parse_args()

    data_files = args.catalogs if args.catalogs else discover_data_files()
    script_mtime = os.path.getmtime(__file__)

    fonts = (
        ImageFont.truetype(FONT_PATH, 30 * S, index=0),   # Pervan Regular
        ImageFont.truetype(FONT_PATH, 13 * S, index=10),  # Location Medium
        ImageFont.truetype(FONT_PATH, 16 * S, index=10),  # Domain Medium
    )

    generated = 0
    skipped = 0
    sizes = []

    for rel_json in data_files:
        json_path = os.path.join(ROOT, rel_json)
        catalog = json.load(open(json_path, "r", encoding="utf-8"))
        landing = catalog.get("landing") or {}
        theme = (landing.get("showcase") or {}).get("theme") or {}
        accent_hex = theme.get("primary") or theme.get("mosaicDarkBg") or "#1E242B"
        accent_rgb = parse_hex_color(accent_hex)
        brand_logo = load_brand_logo(landing.get("logo"))

        for p in catalog.get("products") or []:
            slug = p["id"]
            src_rel = p["image"].lstrip("/")
            src_path = os.path.join(ROOT, src_rel)
            if not os.path.exists(src_path):
                raise FileNotFoundError(f"[{catalog.get('brand')}:{slug}] Missing product image: {src_rel}")

            out_path = os.path.join(OUT_DIR, f"{slug}.jpg")
            if not args.force and os.path.exists(out_path):
                out_mtime = os.path.getmtime(out_path)
                if out_mtime >= max(os.path.getmtime(src_path), script_mtime):
                    skipped += 1
                    sizes.append(os.path.getsize(out_path))
                    continue

            sz = render_pdp_card(src_path, out_path, accent_rgb, brand_logo, fonts)
            if sz > 300 * 1024:
                raise RuntimeError(f"[{slug}] Generated OG JPG exceeds 300 KB WhatsApp limit ({sz} bytes)")
            generated += 1
            sizes.append(sz)

    if sizes:
        sizes_sorted = sorted(sizes)
        min_kb = sizes_sorted[0] / 1024.0
        med_kb = sizes_sorted[len(sizes_sorted) // 2] / 1024.0
        max_kb = sizes_sorted[-1] / 1024.0
        print(
            f"PDP OG cards ready: {generated} generated, {skipped} up-to-date "
            f"(total {len(sizes)}; min={min_kb:.1f} KB, median={med_kb:.1f} KB, max={max_kb:.1f} KB)."
        )


if __name__ == "__main__":
    main()
