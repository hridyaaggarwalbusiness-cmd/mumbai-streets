"""Pack Blender RGBA bakes into the shared LOD facade sheet."""
from pathlib import Path
from PIL import Image, ImageFilter
from sys import argv
dest=Path(argv[1])
sheet=Image.new('RGBA',(4096,2048))
slot=0
for family,count in [('home',20),('arcade',15),('tower',10),('works',10)]:
    for index in range(1,count+1):
        for side in range(2):
            frame=Image.open(dest/f'{family}{index:02}-{side}.png')
            assert frame.size==(256,256) and frame.mode=='RGBA'
            x,y,r,b=frame.getbbox()
            assert x<8 and y<8 and r>248 and b>248,(family,index,side,x,y,r,b)
            clean=frame.filter(ImageFilter.MedianFilter(3))
            clean.putalpha(frame.getchannel("A"))
            sheet.paste(clean,(slot%16*256,slot//16*256))
            slot+=1
# Finish the slow WebP encode before replacing the sheet used by concurrent builds.
from io import BytesIO
from os import getpid
target=Path(__file__).resolve().parents[2]/'public/models/architecture/facades.webp'
encoded=BytesIO()
sheet.save(encoded,format='WEBP',quality=84,method=5)
stage=target.with_suffix(f'.{getpid()}.tmp')
stage.write_bytes(encoded.getvalue())
stage.replace(target)
