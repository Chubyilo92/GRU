import sys, subprocess
sys.path.insert(0,'/home/claude/gru/design/renderer')
import room as RM, marks
from PIL import Image, ImageDraw, ImageFont
f2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
cw,ch=380,240; cols=5
cs=Image.new('RGB',(cols*(cw+20)+20,2*(ch+50)+70),'white'); dr=ImageDraw.Draw(cs)
dr.text((20,20),"Ten softer Grumani marks for above the bed (day 10 room)",fill='#111',font=f2)
for i in range(10):
    o,defs=RM.room(f"m{i}",day=10,mark=i)
    sv=RM.svg(o,defs,"room",cw).replace('viewBox="0 0 600 600"','viewBox="98 222 220 139"')
    open('/tmp/_m.svg','w').write(sv); subprocess.run(['rsvg-convert','-w',str(cw*2),'/tmp/_m.svg','-o','/tmp/_m.png'],check=True)
    im=Image.open('/tmp/_m.png').convert('RGB').resize((cw,ch),Image.LANCZOS)
    x=20+(i%cols)*(cw+20); y=70+(i//cols)*(ch+50)
    cs.paste(im,(x,y)); dr.text((x,y+ch+8),f"{i+1}. {marks.NAMES[i]}",fill='#111',font=f2)
cs.save('/tmp/marks-sheet.png')
