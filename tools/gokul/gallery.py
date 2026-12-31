"""Bundle survey and final game stills. No photo downloads, no external JS."""
from pathlib import Path
import base64,html,sys
base=Path(__file__).resolve().parents[2]
before=Path(sys.argv[1])
after=base/'docs/gokul/final'
dest=Path(sys.argv[2])
pairs=[0,1,2,60,44,29,4,6,12,25,8,15,10,-1,13,16,17,7,14,1,46,46,46]
files=sorted(after.glob('[0-9]*.jpg'))
assert len(files)==23
def uri(path):
 return 'data:image/jpeg;base64,'+base64.b64encode(path.read_bytes()).decode()
def title(i):
 return ['Site plan','Entrance arch','Abdul’s store','Soda counter','Passage','Garden','Temple','Courtyard entry','A Wing','B Wing and Mehta','C Wing','D Wing','Gada staircase','Bhide balcony','Hathi entrance','Clubhouse','Society office','The mosaic','Sakharam','Driver view','Sun','Fog','Rain'][i]
page="""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gokuldham • Field notes</title>
<style>
*{box-sizing:border-box}body{background:#f3eddf;color:#173c38;font:16px/1.55 system-ui,sans-serif;margin:0}main{max-width:1280px;padding:4vw 5vw;margin:auto}header{padding:1rem 0 1.15rem;border-top:4px solid}small,figcaption,em,nav{font:bold 12px/1.4 system-ui;letter-spacing:.13em;text-transform:uppercase}em{color:#9b4229}h1,h2{font:normal clamp(30px,6vw,70px)/1.06 Georgia,serif;letter-spacing:-.045em;margin:.35em 0}h2{font-size:clamp(24px,3vw,40px)}nav{display:flex;flex-wrap:wrap;gap:20px}a{color:inherit;text-underline-offset:4px}article{padding:16px 0 38px;border-top:1px solid #b5b4a4}section{display:grid;grid-template-columns:1fr 1fr;gap:1.2vw}figure{margin:0;min-width:0}img{width:100%;aspect-ratio:16/9;object-fit:contain;background:#172c2a;display:block;cursor:zoom-in}figcaption{margin:10px 0}dialog{border:0;padding:0;max-width:96vw;background:#132d29}dialog img{width:93vw;max-height:92vh;cursor:zoom-out}dialog::backdrop{background:#081412dc}p{max-width:72ch} @media(max-width:720px){section{grid-template-columns:1fr}}@media print{article{break-inside:avoid}}
</style>
<main><header id="top"><small>Gulmohar Gully &nbsp; / &nbsp; Neem Colony</small><h1>Gokuldham Society</h1>
<nav><a href="#s1">Arrival</a><a href="#s6">Garden</a><a href="#s9">Residences</a><a href="#s16">Compound</a><a href="#s21">Weather</a></nav>
<p>The left frame shows the supplied architectural model. The right frame comes from the playable city. Select an image to enlarge it. The staircase, balcony, mosaic and driver views use the nearest original viewpoint for context. The weather sequence uses one camera.</p></header>
"""
for i,(file,ref) in enumerate(zip(files,pairs)):
 page+=f'<article id="s{i+1}"><h2><em>{i+1:02d} &nbsp;</em>{title(i)}</h2><section>'
 for name,path in [('Blueprint · '+str(ref),before/(str(ref)+'.jpg')),('In game · '+title(i),file)]:
  page+=f'<figure><img loading="lazy" alt="{html.escape(name)}" src="{uri(path)}"><figcaption>{name}</figcaption></figure>'
 page+='</section></article>'
page+='''<a href="#top">Back to the entrance ↑</a></main><dialog><img alt="Enlarged view"></dialog><script>const d=document.querySelector("dialog");document.querySelectorAll("figure img").forEach(x=>x.onclick=()=>{d.firstChild.src=x.src;d.showModal()});d.onclick=()=>d.close()</script></html>'''
dest.write_text(page)
