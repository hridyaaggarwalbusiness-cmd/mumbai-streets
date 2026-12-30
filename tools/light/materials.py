"""Synthesize seamless height, roughness and colour maps, cast trim and road decals."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out=Path(__file__).resolve().parents[2]/'public/models/light'
out.mkdir(exist_ok=True,parents=True)
rng=np.random.default_rng(76621)
n=512
y,x=np.mgrid[0:n,0:n]
def noise(w,h=None):
    h=h or w
    a=rng.standard_normal((h,w)).astype('f')
    return np.asarray(Image.fromarray(np.tile(a,(3,3))).resize((n*3,n*3),Image.Resampling.BICUBIC))[n:2*n,n:2*n]
def save(name,data,q=83):
    Image.fromarray(np.clip(data,0,255).astype('uint8')).save(out/(name+'.webp'),quality=q,method=5)
def surface(name,height,roughness,repeatY=False):
    nx=np.roll(height,1,1)-np.roll(height,-1,1)
    ny=np.roll(height,-1,0)-np.roll(height,1,0)
    a=np.dstack([nx,ny,np.ones_like(height)])
    save(name+'-n',127.5+127*a/np.linalg.norm(a,axis=2,keepdims=True),89)
    save(name+'-r',roughness,78)

pores=noise(512)
mineral=noise(188)
streak=noise(78,3)*.7+noise(25,2)
grime=noise(9)*.58+noise(28)*.26+mineral*.15+streak*.28
h=pores*.071+mineral*.10+np.maximum(-grime-.72,0)*1.21
surface('plaster',h,219+grime*25+pores*11)
save('plaster-c',np.dstack([238+grime*17,235+grime*21,231+grime*25])+pores[:,:,None]*5)
gy=y%32
gx=(x+(y//32%2)*32)%64
dist=np.minimum.reduce([gy,32-gy,gx,64-gx])+mineral*.45
bevel=np.minimum(np.maximum(dist/3,0),1)
paver=rng.standard_normal((16,8))[y//32,((x+(y//32%2)*32)//64)%8]
height=bevel*(.93+.22*paver)+.08*pores+.1*mineral
surface('paving',height,202+19*paver-29*bevel+pores*11)
save('paving-c',(116+bevel*54+grime*12+pores*9+paver*11)[:,:,None]*np.array([1,.97,.93]))
surface('tar',.12*pores+.14*mineral+.18*grime,199+pores*13+grime*26+noise(4)*15)
# Four horizontal 128-pixel bands. Match the bevels to each painted moulding.
v=y%128
ridge=lambda centre,width:np.exp(-((v-centre)/width)**2)
height=4*ridge(20,7)+3*ridge(103,5)+ridge(48,4)+.8*ridge(74,2)+pores*.045
height[128:256]+=np.where((x%64<52)&(v>36)&(v<88),3,0)[128:256]
height[256:384]+=np.where((v>29)&(v<93),np.sin(x*np.pi/8)*1.8,0)[256:384]
height[384:]+=2.3*ridge(64,14)[384:]
tint=np.array([[229,206,165],[199,142,86],[151,169,156],[100,116,111]])[y//128]
save('trim-c',tint*(.87+height*.038+grime*.046)[:,:,None])
surface('trim',height,199-height*16+grime*19)
# A four-cell alpha atlas. Dark oil blooms, dry concrete scars, cracks and tyre streaks.
im=Image.new('RGBA',(512,512))
d=ImageDraw.Draw(im)
for _ in range(40):
    u,t=rng.normal((126,128),(37,28));r=rng.uniform(2,35)
    d.ellipse((u-r,t-r*.65,u+r,t+r*.65),fill=(30,19,16,int(rng.uniform(22,88))))
for _ in range(1150):
    u,t=rng.uniform(263,504),rng.uniform(8,248);r=rng.uniform(.2,2.5)
    d.ellipse((u-r,t-r,u+r,t+r),fill=(187,149,104,int(rng.uniform(55,185))))
for j in range(6):
    u,t=128,rng.uniform(285,460)
    for i in range(28):
        X=np.clip(u+rng.uniform(-11,11),8,246);Y=np.clip(t+rng.uniform(-11,11),264,500)
        d.line((u,t,X,Y),(46,36,27,int(168-i*4)),width=2 if i<10 else 1)
        u,t=X,Y
for u in [312,444]:
    for i in range(-13,14):
        for t in range(261,505,6):
            k=u+i+round((t-384)**2/720)
            d.line((k,t,k+1,t+int(rng.integers(2,7))),(22,23,24,int(rng.uniform(17,99)*np.sin((t-257)/254*np.pi))))
im.save(out/'wear.webp',quality=85)

# Periodic, multi-frequency humidity and cloud cover for the skydome.
vapour=sum(noise(5<<j,8<<j)*.63**j for j in range(6))
save('haze',120+vapour*36,91)
