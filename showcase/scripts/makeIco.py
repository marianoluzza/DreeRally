"""Packs the renders of the chosen icon into installer/DreeRally.ico.

npm run capture -- icon-large,icon-small 2048
python scripts/makeIco.py out/sketches ../installer/DreeRally.ico [preview.png]

Up to 24 px the icon is only the letters; from 32 px it also has the gatling and the shots.
"""
import io
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter

SMALL, LARGE = (16, 24), (32, 48, 64, 256)


def cut_out(folder, name):
    """The frame on black with its alpha: solid where the silhouette is, and for the fire, its light."""
    frame = np.asarray(Image.open(f'{folder}/p{name}.png').convert('RGB'), dtype=np.float32) / 255
    solid = np.asarray(Image.open(f'{folder}/p{name}-mask.png').convert('L'), dtype=np.float32) / 255
    light = np.clip((frame.max(axis=2) - 0.04) / 0.96, 0, 1)
    alpha = np.maximum(solid, light)
    colour = np.where(alpha[..., None] > 0, frame / np.maximum(alpha[..., None], 1e-4), 0)
    pixels = np.dstack((np.clip(colour, 0, 1), alpha))
    image = Image.fromarray((pixels * 255 + 0.5).astype(np.uint8), 'RGBA')
    # On a square with the same margin at every size. Nothing may have touched the frame.
    box = Image.fromarray((alpha > 0.1).astype(np.uint8) * 255).getbbox()
    if box[0] == 0 or box[1] == 0 or box[2] == image.width or box[3] == image.height:
        raise SystemExit(f'{name} touches the border of the frame: {box}')
    image = image.crop(box)
    side = int(max(image.size) * 1.03)
    square = Image.new('RGBA', (side, side))
    square.paste(image, ((side - image.width) // 2, (side - image.height) // 2))
    return square


def scaled(source, size):
    icon = source.resize((size, size), Image.LANCZOS)
    if size <= 48:
        rgb = icon.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1, percent=70, threshold=0))
        rgb.putalpha(icon.getchannel('A'))
        icon = rgb
    return icon


def dib(icon):
    """32-bit bitmap, the format every loader takes; only 256 px is stored as PNG."""
    size = icon.width
    pixels = np.asarray(icon)[::-1]
    mask_row = ((size + 31) // 32) * 4
    header = struct.pack('<IiiHHIIiiII', 40, size, size * 2, 1, 32, 0, 0, 0, 0, 0, 0)
    return header + pixels[..., [2, 1, 0, 3]].tobytes() + bytes(mask_row * size)


def main():
    folder, target = sys.argv[1], sys.argv[2]
    small, large = cut_out(folder, 'icon-small'), cut_out(folder, 'icon-large')
    icons = [scaled(small, s) for s in SMALL] + [scaled(large, s) for s in LARGE]
    images = []
    for icon in icons:
        if icon.width == 256:
            buffer = io.BytesIO()
            icon.save(buffer, 'PNG', optimize=True)
            images.append(buffer.getvalue())
        else:
            images.append(dib(icon))
    data = struct.pack('<HHH', 0, 1, len(images))
    offset = len(data) + 16 * len(images)
    for icon, payload in zip(icons, images):
        side = icon.width % 256
        data += struct.pack('<BBBBHHII', side, side, 0, 0, 1, 32, len(payload), offset)
        offset += len(payload)
    with open(target, 'wb') as out:
        out.write(data + b''.join(images))
    if len(sys.argv) > 3:
        sheet = Image.new('RGB', (760, 620), '#f3f3f3')
        sheet.paste('#1b1b1f', (380, 0, 760, 620))
        for x0 in (0, 380):
            y = 16
            big = icons[-1]
            sheet.paste(big, (x0 + 62, y), big)
            y += 272
            for icon in icons[-2::-1]:
                sheet.paste(icon, (x0 + 40, y), icon)
                zoom = icon.resize((icon.width * 2, icon.height * 2), Image.NEAREST) if icon.width <= 32 else None
                if zoom:
                    sheet.paste(zoom, (x0 + 130, y), zoom)
                y += icon.height + 8
        sheet.save(sys.argv[3])


if __name__ == '__main__':
    main()
