"""Bake bilingual enamel plates and the oxide-worn trim swatch."""
from PIL import Image, ImageDraw, ImageFont, ImageChops
from pathlib import Path
import random
img=Image.new('RGB',(1024,1024),'#fffef9')
draw=ImageDraw.Draw(img)
rows=[
 ('फुलांचा बाजार','F L O W E R S', '#9b1e40'),
 ('पुस्तके','B O O K S', '#22796e'),
 ('तिकीट खिडकी','T I C K E T S', '#184674'),
 ('गुलमोहर महाविद्यालय','G U L M O H A R   C O L L E G E', '#803329'),
 ('माल प्रवेश','F R E I G H T   G A T E', '#11517a'),
 ('बस आगार','B U S   D E P O T', '#a32127'),
 ('गिरणी','G U L M O H A R   M I L L S', '#53432f'),
 ('बस थांबा','B U S   S T O P', '#811415'),
 ('मासे बाजार','F I S H   M A R K E T', '#117682'),
 ('रिक्षा','A U T O   S T A N D', '#292b32'),
 ('प्रवेश','E N T R A N C E', '#236449'),
 ('बाहेर','E X I T', '#e46124')]
for i,(large,small,color) in enumerate(rows):
 x,y=(i%2)*512,(i//2)*128
 draw.rectangle((x,y,x+511,y+127),color)
 draw.rounded_rectangle((x+8,y+7,x+503,y+120),8,outline='#ffecc7',width=2)
 for text,face,sz,z in [(large,'/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf',57,49),(small,'DejaVuSans-Bold.ttf',23,96)]:
  while True:
   font=ImageFont.truetype(face,sz)
   left,top,right,bottom=draw.textbbox((0,0),text,font=font)
   if right-left<468:break
   sz-=1
  draw.text((x+256-(left+right)/2,y+z-(top+bottom)/2),text,'#fff1c7',font=font)
rng=random.Random(12213)
for w,h,span in [(1024,1024,21),(237,39,14),(34,128,10)]:
 grain=Image.frombytes('L',(w,h),bytes(255-rng.randrange(span) for i in range(w*h)))
 img=ImageChops.multiply(img,grain.resize(img.size,Image.Resampling.BICUBIC).convert('RGB'))
img.save(Path(__file__).with_name('plates.jpg'),quality=88,subsampling=0)
