"""Contact sheet of the icon sketches: big view and real Windows sizes, on light and dark."""
import sys
from PIL import Image, ImageDraw, ImageFont

src, out = sys.argv[1], sys.argv[2]
names = {'1': 'Embestida', '2': 'Cara a cara', '3': 'Cenital', '4': 'Insignia', '4b': 'Insignia neumático',
         '5': 'Monograma', '5a': 'Monograma limpio', '5b': 'Monograma subrayado'}
big, gap = 440, 26
sizes = [64, 48, 32, 16]
ids = sys.argv[3].split(',') if len(sys.argv) > 3 else list(names)
sheet = Image.new('RGB', (gap + (big + gap) * len(ids), big + 196), '#2b2d33')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 22)
small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 14)
for col, i in enumerate(ids):
    x = gap + col * (big + gap)
    im = Image.open(f'{src}/p{i}.png').convert('RGBA')
    draw.text((x, 12), f'{i}. {names[i]}', fill='#f2f2f2', font=font)
    sheet.paste(im.resize((big, big), Image.LANCZOS), (x, 48), im.resize((big, big), Image.LANCZOS))
    for row, bg in enumerate(('#f3f3f3', '#1b1b1f')):
        y = 48 + big + 14 + row * 66
        draw.rectangle((x, y, x + big, y + 62), fill=bg)
        cx = x + 30
        for s in sizes:
            ic = im.resize((s, s), Image.LANCZOS)
            sheet.paste(ic, (cx, y + (62 - s) // 2), ic)
            cx += s + 34
sheet.save(out)
print(out, sheet.size)
