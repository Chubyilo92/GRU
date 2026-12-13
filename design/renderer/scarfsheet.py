import sys, subprocess
sys.path.insert(0,'.')
import room as RM
from PIL import Image, ImageDraw, ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
def render(day, c, w, out, crop=None):
    o,defs=RM.room(f"r{day}{c}", day=day, scarf=c)
    sv=RM.svg(o,defs,"room",w)
    if crop:
        sv=sv.replace('viewBox="0 0 600 600"',f'viewBox="{crop}"')
    open('/tmp/_r.svg','w').write(sv)
    subprocess.run(['rsvg-convert','/tmp/_r.svg','-o',out],check=True)
    return Image.open(out).convert('RGB')
# full rooms
W=600
sheet=Image.new('RGB',(3*W+40,W+50),'white'); dr=ImageDraw.Draw(sheet)
for k,dd in enumerate((0,6,10)):
    im=render(dd,0,W,'/tmp/_a.png'); sheet.paste(im,(k*(W+20),50)); dr.text((k*(W+20)+6,10),f"Day {dd}",fill='#111',font=F)
sheet.save('/tmp/scarf-rooms.png')
# colour sheet: close-ups of the scarf area on day 10
cw,ch=300,180
cols=5; rows=4
cs=Image.new('RGB',(cols*(cw+24)+12,rows*(ch+44)+60),'white'); dr=ImageDraw.Draw(cs)
dr.text((12,14),"Scarf colours: 12 for points (black and lime is the starter) · 8 Premium in gold",fill='#111',font=f2)
for i in range(20):
    im=render(10,i,cw,'/tmp/_c.png',crop="110 230 200 120")
    x=12+(i%cols)*(cw+24); y=60+(i//cols)*(ch+44)
    cs.paste(im.resize((cw,ch)),(x,y))
    name=RM.SCARVES[i][0]
    dr.text((x,y+ch+6),name,fill='#B8860B' if RM.SCARVES[i][5] else '#111',font=f2)
cs.save('/tmp/scarf-colours.png')
