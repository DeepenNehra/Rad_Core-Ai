"""
Spatial Localization & Heatmap Engine for MEDIVISTA AI.

Annotates medical images with bounding-box overlays and attention
heatmaps, then encodes results to base64 for JSON API transport.
"""

from __future__ import annotations

import base64
import io
import logging
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Colour palette
# ---------------------------------------------------------------------------
_COLOUR_CRITICAL: Tuple[int, int, int] = (255, 50, 50)      # red   — critical
_COLOUR_HIGH_CONF: Tuple[int, int, int] = (255, 165, 0)     # orange — high confidence
_COLOUR_DEFAULT: Tuple[int, int, int] = (255, 220, 0)       # yellow — standard

_BOX_LINE_WIDTH = 3
_HEATMAP_ALPHA = 0.40   # 40 % opacity for heatmap overlay


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _get_finding_colour(finding: dict) -> Tuple[int, int, int]:
    """Return the annotation colour for a finding."""
    if finding.get("is_critical", False):
        return _COLOUR_CRITICAL
    if float(finding.get("confidence", 0.0)) >= 0.80:
        return _COLOUR_HIGH_CONF
    return _COLOUR_DEFAULT


def _get_bbox(
    finding: dict,
    img_width: int,
    img_height: int,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> Optional[Tuple[int, int, int, int]]:
    """
    Extract (x0, y0, x1, y1) pixel coordinates from a finding.

    Accepts both absolute pixel boxes (optionally scaled when the display
    image was resized) and normalised [0,1] boxes.
    Returns None when no bounding-box information is present.
    """
    bbox = finding.get("bounding_box") or finding.get("bbox")
    if not bbox:
        return None

    # Support dict form {x, y, width, height} or {x0, y0, x1, y1}
    if isinstance(bbox, dict):
        if "width" in bbox:
            x0 = bbox.get("x", 0)
            y0 = bbox.get("y", 0)
            x1 = x0 + bbox.get("width", 0)
            y1 = y0 + bbox.get("height", 0)
        else:
            x0 = bbox.get("x0", bbox.get("x", 0))
            y0 = bbox.get("y0", bbox.get("y", 0))
            x1 = bbox.get("x1", x0 + bbox.get("width", 0))
            y1 = bbox.get("y1", y0 + bbox.get("height", 0))
    elif isinstance(bbox, (list, tuple)) and len(bbox) == 4:
        x0, y0, x1, y1 = bbox
    else:
        return None

    # Normalise fractional coordinates -> pixels, or scale pixel boxes when thumbnailed
    if all(0.0 <= float(v) <= 1.0 for v in (x0, y0, x1, y1)):
        x0 = int(round(float(x0) * img_width))
        y0 = int(round(float(y0) * img_height))
        x1 = int(round(float(x1) * img_width))
        y1 = int(round(float(y1) * img_height))
    else:
        x0 = int(round(float(x0) * scale_x))
        y0 = int(round(float(y0) * scale_y))
        x1 = int(round(float(x1) * scale_x))
        y1 = int(round(float(y1) * scale_y))

    bw = max(16, x1 - x0)
    bh = max(16, y1 - y0)
    x0 = max(2, min(x0, max(2, img_width - bw - 2)))
    y0 = max(2, min(y0, max(2, img_height - bh - 2)))
    x1 = min(img_width - 2, x0 + bw)
    y1 = min(img_height - 2, y0 + bh)

    return x0, y0, x1, y1


def _try_load_font(size: int = 14) -> ImageFont.ImageFont:
    """Return a scalable truetype/default font at the requested pixel size."""
    for font_path in (
        "arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        try:
            return ImageFont.truetype(font_path, size)
        except OSError:
            continue
    try:
        return ImageFont.load_default(size=size)  # Pillow >= 10.1
    except TypeError:
        return ImageFont.load_default()


# ---------------------------------------------------------------------------
# Public functions
# ---------------------------------------------------------------------------


def _boxes_overlap(a: Tuple[int, int, int, int], b: Tuple[int, int, int, int]) -> bool:
    return not (a[2] <= b[0] or a[0] >= b[2] or a[3] <= b[1] or a[1] >= b[3])


def draw_bounding_boxes(
    pil_img: Image.Image,
    findings: List[dict],
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> Image.Image:
    """
    Draw colour-coded bounding boxes and non-clipping, non-overlapping labels on *pil_img*.
    """
    annotated = pil_img.convert("RGB").copy()
    draw = ImageDraw.Draw(annotated)
    w, h = annotated.size

    min_dim = max(1, min(w, h))
    line_width = max(2, min(4, min_dim // 150))
    font_size = max(11, min(18, min_dim // 30))
    font = _try_load_font(font_size)

    drawn = 0
    placed_chips: List[Tuple[int, int, int, int]] = []
    pending_labels: List[Tuple[int, int, int, int, Tuple[int, int, int], str, int, int]] = []
    for finding in findings:
        coords = _get_bbox(finding, w, h, scale_x=scale_x, scale_y=scale_y)
        if coords is None:
            continue

        x0, y0, x1, y1 = coords
        # Clamp inside canvas margin so borders are never clipped at edges
        x0 = max(line_width + 1, min(x0, w - line_width - 16))
        y0 = max(line_width + 1, min(y0, h - line_width - 16))
        x1 = max(x0 + 16, min(x1, w - line_width - 2))
        y1 = max(y0 + 16, min(y1, h - line_width - 2))

        colour = _get_finding_colour(finding)

        # Pass 1: crisp dark contrast outer stroke + coloured rectangle
        draw.rectangle(
            [x0 - line_width, y0 - line_width, x1 + line_width, y1 + line_width],
            outline=(15, 23, 42),
        )
        for offset in range(line_width):
            draw.rectangle(
                [x0 - offset, y0 - offset, x1 + offset, y1 + offset],
                outline=colour,
            )

        # Queue label chip placement for Pass 2 so no later box cuts across label text
        label_text = finding.get("label", "Finding")
        short_label = label_text.split("(")[0].strip()
        confidence = float(finding.get("confidence", 0.0))
        display_text = f"{short_label} {confidence * 100:.0f}%"

        try:
            bbox_text = draw.textbbox((0, 0), display_text, font=font)
            text_w = bbox_text[2] - bbox_text[0]
            text_h = bbox_text[3] - bbox_text[1]
        except AttributeError:
            text_w, text_h = draw.textsize(display_text, font=font)  # type: ignore[attr-defined]

        pad_x = 6
        pad_y = 4
        chip_w = min(w - 4, text_w + pad_x * 2)
        chip_h = text_h + pad_y * 2

        chip_x0 = max(2, min(x0, w - chip_w - 2))
        candidates_y = []
        if y0 >= chip_h + 3:
            candidates_y.append(y0 - chip_h - 2)
        if y1 + chip_h + 3 <= h:
            candidates_y.append(y1 + 2)
        candidates_y.append(max(2, y0 + 3))

        chip_y0 = candidates_y[0]
        for cy in candidates_y:
            cand = (chip_x0, cy, min(w - 1, chip_x0 + chip_w), min(h - 1, cy + chip_h))
            if not any(_boxes_overlap(cand, prev) for prev in placed_chips):
                chip_y0 = cy
                break
        else:
            while any(
                _boxes_overlap((chip_x0, chip_y0, chip_x0 + chip_w, chip_y0 + chip_h), prev)
                for prev in placed_chips
            ) and chip_y0 + chip_h + 4 < h:
                chip_y0 += chip_h + 3

        chip_x1 = min(w - 1, chip_x0 + chip_w)
        chip_y1 = min(h - 1, chip_y0 + chip_h)
        placed_chips.append((chip_x0, chip_y0, chip_x1, chip_y1))
        pending_labels.append((chip_x0, chip_y0, chip_x1, chip_y1, colour, display_text, pad_x, pad_y))

        drawn += 1

    # Pass 2: draw all label chips above all bounding box outlines
    for chip_x0, chip_y0, chip_x1, chip_y1, colour, display_text, pad_x, pad_y in pending_labels:
        draw.rectangle([chip_x0, chip_y0, chip_x1, chip_y1], fill=colour)
        draw.text((chip_x0 + pad_x, chip_y0 + pad_y - 1), display_text, fill=(255, 255, 255), font=font)

    logger.debug("Drew %d bounding boxes on image (%dx%d).", drawn, w, h)
    return annotated


def generate_attention_heatmap(
    pil_img: Image.Image,
    findings: List[dict],
    scale_x: float = 1.0,
    scale_y: float = 1.0,
) -> Image.Image:
    """
    Generate a semi-transparent Gaussian-blurred heatmap overlay.

    For each finding that carries a bounding box, a solid colour patch is
    painted on a blank RGBA canvas and then blurred.  The final heatmap is
    composited over the original image at ``_HEATMAP_ALPHA`` opacity.

    Parameters
    ----------
    pil_img:
        Source medical image.
    findings:
        List of finding dicts.

    Returns
    -------
    Image.Image
        RGB composite (original + heatmap).
    """
    base = pil_img.convert("RGBA")
    w, h = base.size

    # Blank RGBA overlay
    heatmap_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    heatmap_draw = ImageDraw.Draw(heatmap_layer)

    any_drawn = False
    for finding in findings:
        coords = _get_bbox(finding, w, h, scale_x=scale_x, scale_y=scale_y)
        if coords is None:
            continue

        x0, y0, x1, y1 = coords
        colour = _get_finding_colour(finding)
        # Paint filled rectangle on heatmap layer with moderate opacity
        heatmap_draw.rectangle([x0, y0, x1, y1], fill=(*colour, 180))
        any_drawn = True

    if any_drawn:
        # Scale Gaussian blur proportionally to image dimensions
        blur_radius = max(6, min(22, min(w, h) // 24))
        heatmap_layer = heatmap_layer.filter(ImageFilter.GaussianBlur(radius=blur_radius))

    # Composite: heatmap_layer at _HEATMAP_ALPHA on top of base
    alpha_channel = heatmap_layer.getchannel("A")
    # Scale the existing alpha by the global overlay alpha
    alpha_array = np.array(alpha_channel, dtype=np.float32) * _HEATMAP_ALPHA
    alpha_channel_scaled = Image.fromarray(alpha_array.astype(np.uint8))
    heatmap_layer.putalpha(alpha_channel_scaled)

    composite = Image.alpha_composite(base, heatmap_layer)
    return composite.convert("RGB")


def encode_image_to_base64(pil_img: Image.Image) -> str:
    """
    Encode a PIL image as a base64 PNG string for JSON transport.
    """
    buffer = io.BytesIO()
    pil_img.convert("RGB").save(buffer, format="PNG", compress_level=4)
    buffer.seek(0)
    return base64.b64encode(buffer.read()).decode("utf-8")


def run_grounding(pil_img: Image.Image, findings: List[dict]) -> dict:
    """
    Full grounding pipeline: annotate + heatmap + base64 encode.
    """
    working_img = pil_img.convert("RGB").copy()
    orig_w, orig_h = working_img.size
    if max(working_img.size) > 768:
        working_img.thumbnail((768, 768), Image.Resampling.LANCZOS)

    w, h = working_img.size
    scale_x = w / float(max(1, orig_w))
    scale_y = h / float(max(1, orig_h))

    # Count how many findings actually have spatial information
    grounded_count = sum(
        1 for f in findings if _get_bbox(f, w, h, scale_x=scale_x, scale_y=scale_y) is not None
    )

    # Annotated image
    try:
        annotated = draw_bounding_boxes(working_img, findings, scale_x=scale_x, scale_y=scale_y)
    except Exception as exc:
        logger.warning("draw_bounding_boxes failed: %s — returning original.", exc)
        annotated = working_img

    # Heatmap image
    try:
        heatmap = generate_attention_heatmap(working_img, findings, scale_x=scale_x, scale_y=scale_y)
    except Exception as exc:
        logger.warning("generate_attention_heatmap failed: %s — returning original.", exc)
        heatmap = working_img

    return {
        "annotated_image_b64": encode_image_to_base64(annotated),
        "heatmap_image_b64": encode_image_to_base64(heatmap),
        "grounded_findings_count": grounded_count,
    }


def run_multi_panel_grounding(panel_items: List[dict]) -> dict:
    """
    Renders a multi-panel (e.g., 3-plane brain MRI or 4-sequence FLAIR/T1/T1ce/T2)
    annotated bounding-box and heatmap composite grid.
    """
    if not panel_items:
        return {"annotated_image_b64": "", "heatmap_image_b64": "", "grounded_findings_count": 0}

    if len(panel_items) == 1:
        item = panel_items[0]
        return run_grounding(item["pil_img"], item.get("findings", []))

    n = min(4, len(panel_items))
    cols = 2 if n == 4 else n
    rows = 2 if n == 4 else 1
    tile_size = 384
    header_h = 28
    pad = 8

    canvas_w = cols * tile_size + (cols + 1) * pad
    canvas_h = rows * (tile_size + header_h) + (rows + 1) * pad
    ann_canvas = Image.new("RGB", (canvas_w, canvas_h), (20, 18, 16))
    hm_canvas = Image.new("RGB", (canvas_w, canvas_h), (20, 18, 16))
    ann_draw = ImageDraw.Draw(ann_canvas)
    hm_draw = ImageDraw.Draw(hm_canvas)
    title_font = _try_load_font(13)

    grounded_total = 0
    for idx, item in enumerate(panel_items[:4]):
        src = item["pil_img"].convert("RGB")
        orig_w, orig_h = src.size
        src_resized = src.copy()
        src_resized.thumbnail((tile_size, tile_size), Image.Resampling.LANCZOS)
        rw, rh = src_resized.size
        sx = rw / float(max(1, orig_w))
        sy = rh / float(max(1, orig_h))

        p_findings = item.get("findings", [])
        grounded_total += sum(
            1 for f in p_findings if _get_bbox(f, rw, rh, scale_x=sx, scale_y=sy) is not None
        )

        try:
            ann_tile = draw_bounding_boxes(src_resized, p_findings, scale_x=sx, scale_y=sy)
        except Exception:
            ann_tile = src_resized
        try:
            hm_tile = generate_attention_heatmap(src_resized, p_findings, scale_x=sx, scale_y=sy)
        except Exception:
            hm_tile = src_resized

        r_idx = idx // cols
        c_idx = idx % cols
        ox = pad + c_idx * (tile_size + pad)
        oy = pad + r_idx * (tile_size + header_h + pad)

        # Header label bar
        label = str(item.get("title") or f"View {idx + 1}")
        for d in (ann_draw, hm_draw):
            d.rectangle([ox, oy, ox + tile_size, oy + header_h], fill=(38, 34, 30))
            d.text((ox + 10, oy + 6), label, fill=(255, 228, 225), font=title_font)

        # Center resized scan tile cleanly inside tile_size x tile_size slot
        px = ox + (tile_size - rw) // 2
        py = oy + header_h + (tile_size - rh) // 2
        ann_canvas.paste(ann_tile, (px, py))
        hm_canvas.paste(hm_tile, (px, py))

    return {
        "annotated_image_b64": encode_image_to_base64(ann_canvas),
        "heatmap_image_b64": encode_image_to_base64(hm_canvas),
        "grounded_findings_count": grounded_total,
    }
