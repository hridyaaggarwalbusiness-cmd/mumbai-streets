"""Make contact sheets and a self-contained local index for captured gameplay."""
from pathlib import Path
import json
import argparse
from string import Template
from PIL import Image, ImageDraw, ImageFont

root=Path(__file__).resolve().parents[1]
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('folder',type=Path,help='folder containing maps, validation, look, cameras and before')
out=cli.parse_args().folder
areas=json.loads((root/'docs/checks/geography.json').read_text())['districts']
ink='#112828'
paper='#f2efdf'
gold='#ffbc56'
font=ImageFont.truetype('DejaVuSans-Bold.ttf',18)
title=ImageFont.truetype('DejaVuSerif-Bold.ttf',31)

def sheet(name,heading,items,cols,w,h):
    canvas=Image.new('RGB',(32+cols*(w+16),86+((len(items)+cols-1)//cols)*(h+58)),ink)
    d=ImageDraw.Draw(canvas)
    d.text((24,19),heading,fill=paper,font=title)
    for i,(label,src) in enumerate(items):
        x,y=24+(i%cols)*(w+16),78+(i//cols)*(h+58)
        with Image.open(out/src) as raw:
            im=raw.convert('RGB')
            assert abs(im.width/im.height-w/h)<.01, src
            canvas.paste(im.resize((w,h),Image.Resampling.LANCZOS),(x,y))
        d.text((x,y+h+10),label,font=font,fill=gold)
    canvas.save(out/name,quality=92)

sheet('districts.jpg','Gulmohar Gully    /    District approaches',
      [(f"{a['district']:02}   {a['name']}",f"look/{a['district']:02}.jpg") for a in areas],3,512,288)
weather=['Sun','Fog','Night rain']
cameras=['Chase','Driver','Side']
pairs=[]
for w in range(7,10):
    for c in range(1,4):
        caption=weather[w-7]+'   /   '+cameras[c-1]
        pairs.extend([('Original   ·   '+caption,f'before/{w}{c}.png'),('City   ·   '+caption,f'cameras/{w}{c}.jpg')])
sheet('comparisons.jpg','Gulmohar Gully    /    Original and city build',pairs,2,608,342)
sheet('weather.jpg','Gulmohar Gully    /    Weather and cameras',pairs[1::2],3,512,288)

html=Template("""<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gulmohar Gully • Driving survey</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#102323;color:#efeddf;font:16px/1.55 system-ui,sans-serif}
main{width:min(1140px,93%);margin:3rem auto}h1,h2{font-family:Georgia,serif;line-height:1.1;font-weight:normal}
h1{font-size:clamp(42px,7vw,86px);margin:16px 0}h2{font-size:34px;margin:12px 0 20px}
p{max-width:76ch;color:#b7ccc6}small{color:#ffbe5a;font-weight:700;letter-spacing:.15em}
nav{display:flex;flex-wrap:wrap;gap:8px 22px}a{color:#ffcb79;text-underline-offset:.3em}
section{border-top:1px solid #39514f;padding:30px 0;margin-top:32px}img,video{display:block;width:100%;border-radius:7px;background:#071819}
video{aspect-ratio:16/9}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
select,button{border-radius:5px;background:#1d3f3d;color:inherit;font:inherit;border:1px solid #547773;padding:8px 12px;cursor:pointer;margin:0 6px 12px 0}
button.active{background:#ffbb56;color:#102323}label{display:inline-block;margin-right:18px}figcaption{padding:10px 0;color:#cadbd7}figure{margin:0}
#plan{margin-top:12px}#plan.single{width:min(760px,100%);margin:auto}
@media(max-width:690px){.pair{grid-template-columns:1fr}main{margin:1rem auto}}
</style>
<main>
<small>GULMOHAR GULLY &nbsp; / &nbsp; DEVELOPMENT BUILD</small>
<h1>Driving survey</h1>
<p>5 × 5 km &nbsp; · &nbsp; 87.218 km of road centrelines &nbsp; · &nbsp; 104 junctions &nbsp; · &nbsp; 446 routed stops</p>
<nav><a href="#districts">Districts</a><a href="#map">Alignment</a><a href="#weather">Cameras</a><a href="#film">Journeys</a><a href="TEST_RESULTS.md">Test report</a><a href="KNOWN_ISSUES.md">Limitations</a></nav>
<section id="districts"><h2>At the kerb</h2>
<select id="area" aria-label="Choose district"></select><button id="next">Next district →</button>
<div class="pair"><figure><img id="street" alt="Chase camera looking at the district"><figcaption id="note"></figcaption></figure>
<figure><img id="sky" alt="North-up in-game survey"><figcaption id="measure"></figcaption></figure></div>
</section>
<section id="map"><h2>Check the alignment</h2><p>Each pair shows a WebGL capture on the left and the same view with the supplied coordinates on the right. Gold follows the road centrelines, cyan follows the shore, magenta follows the tracks and white rings identify the landmark anchors. The camera looks north up. Peripheral land beyond the 5 km boundary is scenery.</p>
<button class="active" id="all">Whole city</button><button id="local"></button><a href="maps/00.png">Raw frame</a>
<img id="plan" src="validation/00.jpg" alt="City and survey overlay"></section>
<section id="weather"><h2>From the original street to Neem Colony</h2>
<label>Weather <select id="mode"><option>Sun</option><option>Fog</option><option>Night rain</option></select></label>
<label>Camera <select id="cam"><option>Chase</option><option>Driver</option><option>Side</option></select></label>
<div class="pair"><figure><img id="before" alt="Original scene"><figcaption>Original 600 m version</figcaption></figure><figure><img id="after" alt="New scene"><figcaption>City build</figcaption></figure></div></section>
<section id="film"><h2>Two drives</h2><p>These silent time-lapses use sampled gameplay frames from an automated driver. They cannot demonstrate real-time frame rate.</p>
<div class="pair"><figure><video controls preload="metadata" src="journey.mp4"></video><figcaption>Manik Tailors to Central Station · 20 captures</figcaption></figure>
<figure><video controls preload="metadata" src="cross-city.mp4"></video><figcaption>North to south by Sea Link · 24 captures</figcaption></figure></div>
<nav><a href="summary.json">20 paid rides</a><a href="coverage.json">Road-by-road results</a><a href="profile/cells-128.json">Renderer timings</a><a href="map-ui.png">Waypoint selection</a><a href="fuel.png">CNG dashboard</a></nav>
</section></main>
<script>
const areas=$data, get=id=>document.getElementById(id), area=get('area');
for(const a of areas)area.add(new Option(('0'+a.district).slice(-2)+'   '+a.name,a.district));
function overlay(local){
 get('all').classList.toggle('active',!local);get('local').classList.toggle('active',local);
 get('plan').src='validation/'+(local?('0'+area.value).slice(-2):'00')+'.jpg'
}
function show(){
 const a=areas[area.selectedIndex],id=('0'+a.district).slice(-2);
 get('street').src='look/'+id+'.jpg';get('sky').src='maps/'+id+'.png';
 get('note').textContent=a.name+' · '+a.stops+' stops'+(a.district===5?' · Promenade view on edge 7':'');
 get('measure').textContent='Approach on edge '+a.edge+' · Building offset '+a.footprintOffsetM+' m';
 get('local').textContent=a.name;overlay(get('local').classList.contains('active'))
}
function weather(){
 const id=String(7+get('mode').selectedIndex)+String(1+get('cam').selectedIndex);
 get('before').src='before/'+id+'.png';get('after').src='cameras/'+id+'.jpg'
}
get('mode').onchange=get('cam').onchange=weather;
get('all').onclick=()=>overlay(false);get('local').onclick=()=>overlay(true);
get('next').onclick=()=>{area.selectedIndex=(area.selectedIndex+1)%areas.length;show()};
area.onchange=show;show();weather();
</script></html>""")
(out/'index.html').write_text(html.substitute(data=json.dumps(areas)),encoding='utf-8')
