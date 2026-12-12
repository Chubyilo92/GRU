import json
live=json.load(open('/tmp/mock/sam_live.json')); parts=json.load(open('/tmp/mock/parts.json'))
html='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Grumani drawing test</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif;background:#F7F6FA;color:#14141A;-webkit-tap-highlight-color:transparent}
header{padding:16px 18px 6px;display:flex;justify-content:space-between;align-items:baseline}
header b{font-size:18px}
#meter{font-size:11px;color:#4b4b57;font-variant-numeric:tabular-nums;text-align:right}
#meter span{font-weight:800;color:#14141A}
.stage{margin:8px 14px;height:56vh;max-height:520px;border-radius:26px;background:#E9E8EF;position:relative;overflow:hidden}
.stage svg{position:absolute;inset:0;width:100%;height:100%}
.row{display:flex;gap:8px;padding:8px 14px;flex-wrap:wrap}
button{flex:1;min-width:30%;border:none;border-radius:14px;padding:13px 6px;font-size:15px;font-weight:700;background:#fff;color:#14141A;box-shadow:0 1px 3px rgba(0,0,0,.06)}
button.on{background:#14141A;color:#fff}
.lab{padding:10px 16px 0;font-size:12px;font-weight:700;color:#7a7a86;letter-spacing:.4px}
#grid{display:none;grid-template-columns:repeat(5,1fr);gap:6px;padding:8px 14px}
#grid .c{aspect-ratio:.55;border-radius:12px;background:#E9E8EF;overflow:hidden;position:relative}
#grid svg{width:100%;height:100%}
.note{font-size:12px;color:#7a7a86;padding:10px 16px 30px;line-height:1.45}
</style></head><body>
<header><b>Grumani · drawing test</b><div id="meter"><span id="fps">–</span> fps<br>slowest frame <span id="worst">–</span> ms<br>last swap <span id="swap">–</span> ms</div></header>
<div class="stage" id="stage"></div>
<div class="lab">THE DAY (animation engine)</div>
<div class="row"><button data-day="d0">Day 0</button><button data-day="d6" class="on">Day 6</button><button data-day="goal">Goal</button></div>
<div class="lab">SWAP A PART (build and shop engine)</div>
<div class="row"><button id="top">Next top</button><button id="hair">Next hair</button></div>
<div class="row"><button id="ten">Show 10 Sams at once</button></div>
<div id="grid"></div>
<p class="note">What to look for: Sam should look like the renders, breathe and blink smoothly, and change instantly. The counter should sit near 60 fps (120 on newer iPhones). This runs in the phone's browser, which is slower than the real app.</p>
<script>
const LIVE=__LIVE__, PARTS=__PARTS__;
const stage=document.getElementById('stage');
const NS='http://www.w3.org/2000/svg';
let mode='day', day='d6', ti=0, hi=0, shut=false;
function svgFor(inner,defs,vb){return `<svg xmlns="${NS}" viewBox="${vb}" preserveAspectRatio="xMidYMax meet"><defs>${defs}</defs><g class="body">${inner}</g></svg>`}
function draw(){
  const t0=performance.now();
  if(mode==='day'){const L=LIVE[day]; stage.innerHTML=svgFor(shut?L.shut:L.open, shut?L.defsb:L.defs,'-40 -100 380 740');}
  else{const P=PARTS.v[ti+'_'+hi]; stage.innerHTML=svgFor(P.i.replace(/^<rect[^>]*><\/rect>/,''),P.d,'0 0 300 720');}
  requestAnimationFrame(()=>{document.getElementById('swap').textContent=Math.round(performance.now()-t0)});
}
document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{mode='day';day=b.dataset.day;document.querySelectorAll('[data-day]').forEach(x=>x.classList.toggle('on',x===b));draw()});
document.getElementById('top').onclick=()=>{mode='part';ti=(ti+1)%PARTS.tops.length;document.querySelectorAll('[data-day]').forEach(x=>x.classList.remove('on'));draw()};
document.getElementById('hair').onclick=()=>{mode='part';hi=(hi+1)%PARTS.hairs.length;document.querySelectorAll('[data-day]').forEach(x=>x.classList.remove('on'));draw()};
// ten Sams: unique ids per copy
function uniq(s,p){return s.replace(/id="([^"]+)"/g,(m,a)=>`id="${p}${a}"`).replace(/url\\(#([^)]+)\\)/g,(m,a)=>`url(#${p}${a})`).replace(/href="#([^"]+)"/g,(m,a)=>`href="#${p}${a}"`)}
const grid=document.getElementById('grid');let tenOn=false;
document.getElementById('ten').onclick=e=>{tenOn=!tenOn;e.target.classList.toggle('on',tenOn);grid.style.display=tenOn?'grid':'none';
  if(tenOn&&!grid.children.length){const keys=['d0','d6','goal'];for(let k=0;k<10;k++){const L=LIVE[keys[k%3]];const c=document.createElement('div');c.className='c';c.innerHTML=uniq(svgFor(L.open,L.defs,'-40 -100 380 740'),'c'+k+'_');grid.appendChild(c)}}};
draw();
// animation: breathing every frame, blink every 3-5 s
let frames=0,last=performance.now(),worst=0,prev=performance.now(),nextBlink=performance.now()+3000;
function tick(now){
  const dt=now-prev;prev=now;if(dt>worst)worst=dt;frames++;
  const b=Math.sin(now/1000*2*Math.PI/4)*0.012;
  stage.querySelectorAll('.body').forEach(g=>g.setAttribute('transform',`translate(150 620) scale(1 ${1+b}) translate(-150 -620)`));
  if(tenOn)grid.querySelectorAll('.body').forEach((g,i)=>{const bb=Math.sin(now/1000*2*Math.PI/4+i)*0.012;g.setAttribute('transform',`translate(150 620) scale(1 ${1+bb}) translate(-150 -620)`)});
  if(mode==='day'&&now>nextBlink&&!shut){shut=true;draw();setTimeout(()=>{shut=false;draw()},120);nextBlink=now+3000+Math.random()*2000}
  if(now-last>=1000){document.getElementById('fps').textContent=Math.round(frames*1000/(now-last));document.getElementById('worst').textContent=Math.round(worst);frames=0;worst=0;last=now}
  requestAnimationFrame(tick)}
requestAnimationFrame(tick);
</script></body></html>'''
html=html.replace('__LIVE__',json.dumps(live)).replace('__PARTS__',json.dumps(parts))
open('/tmp/live/index.html','w').write(html)
print(len(html)//1024,'KB')
