"""Bake original Marathi lettering and a lightly weathered paint swatch."""
from pathlib import Path
import random
from PIL import Image, ImageDraw, ImageFont, ImageChops
r=random.Random(1942)
img=Image.new("RGB",(1024,1024),"#ffffff")
d=ImageDraw.Draw(img)
for i,(name,ink,bg) in enumerate([
 ("कटिंग चहा","fff1bf","a52227"),("उसाचा रस","fff5c0","126042"),
 ("नारळ पाणी","145045","fcdd86"),("ताजी भाजी","fff7e1","39632e"),
 ("वडा पाव","611c26","feb63e"),("वृत्तपत्रे","fbecd5","223962"),
 ("पिण्याचे पाणी","ffffff","216da7"),("टपाल","fddb42","a81f24"),
 ("मदत केंद्र","ffffff","244064"),("बस थांबा","ffffff","b63221"),
 ("रिक्षा थांबा","f7c754","26262a"),("टॅक्सी","181920","ffcf43"),
 ("मध्य स्थानक","222329","f9bc40"),("गुलमोहर मार्ग","fff5dc","204776")
 ]):
    x,y=(i%2)*512,(i//2)*128
    d.rectangle((x,y,x+511,y+127),"#"+bg)
    d.rectangle((x+10,y+9,x+501,y+118),outline="#"+ink,width=2)
    f=ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",78)
    x0,y0,x1,y1=d.textbbox((0,0),name,font=f)
    assert x1-x0<480
    d.text((x+256-(x0+x1)/2,y+64-(y0+y1)/2),name,"#"+ink,font=f)
for w,h,span in [(64,64,14),(1024,1024,19),(220,19,9)]:
    grit=Image.frombytes("L",(w,h),bytes(255-r.randrange(span) for _ in range(w*h)))
    img=ImageChops.multiply(img,grit.resize(img.size,Image.Resampling.BICUBIC).convert("RGB"))
img.save(Path(__file__).with_name('enamel.jpg'),quality=89,subsampling=0)
