"""12 wall paints (points) + 4 Premium metallic paints (gold trim, glow, light sweeps) -> /tmp/paints.png"""
import sys, subprocess, tempfile, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pieces
import room as RM, pieces_c as C
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
def tile(c, under=""):
    o, d = RM.room("p", day=10, wallc=c, under=under)
    sv = RM.svg(o, d, "room", 300).replace('viewBox="0 0 600 600"', 'viewBox="0 0 600 480"').replace('width="300" height="300"', 'width="300" height="240"')
    p = tempfile.mktemp(suffix=".svg"); open(p, "w").write(sv)
    subprocess.run(["rsvg-convert", "-w", "600", p, "-o", p + ".png"], check=True)
    return Image.open(p + ".png").convert("RGB").resize((300, 240))
prem = [("#E3C16F", "Metallic gold"), ("#E8B4A0", "Rose gold"), ("#0F1B3D", "Midnight metallic"), ("#0F6B4B", "Emerald metallic")]
H = 70 + 4 * 270 + 10
im = Image.new("RGB", (4 * 312 + 12, H), "white"); dr = ImageDraw.Draw(im)
dr.text((12, 18), "Wall paints: 12 for points, 4 Premium", fill="#111", font=F)
for k, (c, n) in enumerate(zip(C.PAINTS, C.PAINT_NAMES)):
    x = 12 + (k % 4) * 312; y = 60 + (k // 4) * 270
    im.paste(tile(c), (x, y)); dr.text((x, y + 244), n, fill="#555", font=F)
y0 = 60 + 3 * 270
dr.rectangle((0, y0 - 8, im.width, H), fill="#FFF6D6")
for k, (c, n) in enumerate(prem):
    x = 12 + k * 312
    im.paste(tile(c, C._trim()), (x, y0))
    dr.rectangle((x - 2, y0 - 2, x + 301, y0 + 241), outline="#D4AF37", width=3)
    dr.text((x, y0 + 246), n, fill="#7A5E10", font=F)
im.save(sys.argv[1] if len(sys.argv) > 1 else "/tmp/paints.png")
