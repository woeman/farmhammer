"""Forges the title's lettering: Grenze Gotisch cut into iron ridges, lit cold from above and by a fire from below, with spires and ploughshare points added.

Not needed to run the game. To use it: pip install fonttools brotli numpy scipy pillow, then python3 tools/make-lettering.py
Writes assets/title/farmhammer.webp (two lines, for a phone held upright) and assets/title/farmhammer-wide.webp (one line).
"""
import io
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

SIZE = 620  # The letters' size while they are being made. The picture is saved smaller.
font_file = TTFont('assets/fonts/grenze-gotisch.woff2')
font_file.flavor = None
instantiateVariableFont(font_file, {'wght': 900}, inplace=True)
raw = io.BytesIO()
font_file.save(raw)
font = ImageFont.truetype(io.BytesIO(raw.getvalue()), SIZE)


def noise(shape, cell, seed):
    """Soft blotches, about `cell` pixels across, from 0 to 1."""
    grid = np.random.default_rng(seed).random((shape[0] // cell + 3, shape[1] // cell + 3)).astype(np.float32)
    big = Image.fromarray((grid * 255).astype(np.uint8)).resize((grid.shape[1] * cell, grid.shape[0] * cell), Image.BICUBIC)
    return np.asarray(big, np.float32)[:shape[0], :shape[1]] / 255


def spike(draw, x, y, wide, long, lean=0):
    """A thorn from (x, y): up when `long` is positive, down when it is negative."""
    draw.polygon([(x - wide / 2, y), (x - wide * 0.2, y - long * 0.35), (x + lean, y - long), (x + wide * 0.2, y - long * 0.35), (x + wide / 2, y)], fill=255)


def share(draw, x, y, wide, long):
    """A ploughshare hanging point down from (x, y)."""
    draw.polygon([(x - wide * 0.16, y), (x + wide * 0.16, y), (x + wide * 0.2, y + long * 0.2), (x + wide / 2, y + long * 0.3), (x + wide * 0.16, y + long * 0.62), (x, y + long), (x - wide * 0.16, y + long * 0.62), (x - wide / 2, y + long * 0.3), (x - wide * 0.2, y + long * 0.2)], fill=255)


def letters(lines, wide, high):
    """The outline of the words. Each line is [text, x, baseline], and is thorned where its letters are tallest and lowest."""
    mask = Image.new('L', (wide, high), 0)
    draw = ImageDraw.Draw(mask)
    for text, x, base in lines:
        draw.text((x, base), text, font=font, fill=255, anchor='ls')
        for i, letter in enumerate(text):
            left = x + font.getlength(text[:i])
            box = font.getbbox(letter, anchor='ls')
            a, b, top, bottom = left + box[0], left + box[2], base + box[1], base + box[3]
            if letter in 'Fh':
                spike(draw, a + (b - a) * (0.2 if letter == 'h' else 0.34), top + 34, 54, 190)
            if letter == 'F':
                spike(draw, a + 40, bottom - 40, 46, -150, 10)
            if letter == 'h':
                spike(draw, a + (b - a) * 0.24, base - 30, 44, -150, -8)
            if letter == 'r' and i == len(text) - 1:
                spike(draw, b - 40, top + 66, 40, 150, 34)
            if letter == 'm':
                spike(draw, (a + b) / 2, bottom - 30, 46, -120)
    return mask


def forge(mask, name, width):
    """Turns an outline into lit metal and saves it."""
    inside = np.asarray(mask, np.float32) / 255
    solid = inside > 0.5
    far = nd.distance_transform_edt(solid).astype(np.float32)
    # A ridge down the middle of every stroke, a flat step near the edge, and hammer marks all over.
    high = np.minimum(far, 9) * 1.5 + np.clip(far - 17, 0, 60) * 1.05
    high = nd.gaussian_filter(high, 1.5) + (noise(solid.shape, 60, 1) - 0.5) * 5 + (noise(solid.shape, 11, 2) - 0.5) * 1.2
    dy, dx = np.gradient(high)
    size = np.sqrt(dx * dx + dy * dy + 1)
    nx, ny, nz = -dx / size, -dy / size, 1 / size
    dirt = noise(solid.shape, 90, 3) * 0.6 + noise(solid.shape, 23, 4) * 0.4
    rows = np.linspace(0, 1, solid.shape[0], dtype=np.float32)[:, None]

    def light(x, y, z, sharp):
        n = (x * x + y * y + z * z) ** 0.5
        return np.clip((nx * x + ny * y + nz * z) / n, 0, 1) ** sharp

    cold, fire, face = light(-0.45, -0.8, 0.5, 2.2), light(0.25, 0.95, 0.3, 1.5), light(0, -0.15, 1, 3)
    glint = light(-0.3, -0.62, 0.72, 26)
    out = np.zeros((*solid.shape, 3), np.float32)
    for i, (base, c, f, g) in enumerate(zip((0.27, 0.25, 0.235), (1.35, 1.26, 1.1), (1.25, 0.42, 0.07), (1, 0.95, 0.85))):
        out[..., i] = base * (0.5 + 0.8 * face) * (0.75 + 0.5 * dirt) + c * cold * (0.68 + 0.32 * dirt) * (1.12 - 0.3 * rows) + f * fire * (0.3 + 0.75 * rows) + g * glint * 0.75
    # The cut line between the edge and the ridge is still hot, more so low down.
    seam = np.exp(-((far - 14) / 2.3) ** 2) * solid * np.clip(1.7 * dirt - 0.35, 0, 1) * (0.45 + 0.75 * rows)
    for i, k in enumerate((1.5, 0.62, 0.12)):
        out[..., i] += seam * k
    out = np.clip(out, 0, 1.6)
    out = out / (1 + out * 0.28) * 1.16
    # Behind it: a black edge to stand clear of any picture, and the fire's glow.
    edge = np.clip(nd.gaussian_filter(nd.maximum_filter(inside, 15), 3), 0, 1)
    small = mask.resize((mask.width // 4, mask.height // 4))
    glow = np.asarray(small.filter(ImageFilter.GaussianBlur(17)).resize(mask.size, Image.BICUBIC), np.float32) / 255
    alpha = np.maximum(np.maximum(inside, edge * 0.94), glow * 0.5)
    lit = np.clip((glow - edge * 0.9), 0, 1)
    picture = np.zeros((*solid.shape, 4), np.float32)
    for i, k in enumerate((0.75, 0.24, 0.05)):
        picture[..., i] = out[..., i] * inside + (1 - inside) * lit * k
    picture[..., 3] = alpha
    image = Image.fromarray((np.clip(picture, 0, 1) * 255).astype(np.uint8), 'RGBA')
    image = image.crop(image.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox())
    image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    image.save(f'assets/title/{name}.webp', quality=86, method=6)
    print(name, image.size)


first, second = font.getlength('Farm'), font.getlength('hammer')
wide = int(second + 260)
forge(letters([['Farm', (wide - first) / 2 - 20, 690], ['hammer', 130, 1130]], wide, 1420), 'farmhammer', 1080)
whole = font.getlength('Farmhammer')
forge(letters([['Farmhammer', 130, 690]], int(whole + 260), 960), 'farmhammer-wide', 1400)
