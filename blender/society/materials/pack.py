"""Compile the original material atlas and three Cycles bake outputs for WebGL.
Run python pack.py CACHE_DIRECTORY /absolute/path/to/basisu after bake.py.
"""
from pathlib import Path
import sys
import subprocess
import numpy as np
from PIL import Image

cache=Path(sys.argv[1])
encoder=Path(sys.argv[2])
root=Path(__file__).resolve().parents[3]
out=root/'public/society/textures'
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(1187)
def pixels(p,n):
    return np.asarray(Image.open(cache/p).convert('RGB').resize((n,n),Image.Resampling.BICUBIC),np.float32)/255
def noise(n,k):
    src=rng.standard_normal((k,k)).astype(np.float32)
    return np.asarray(Image.fromarray(src).resize((n,n),Image.Resampling.BICUBIC))
def normals(height,amount):
    dx=np.roll(height,1,axis=1)-np.roll(height,-1,axis=1)
    dy=np.roll(height,-1,axis=0)-np.roll(height,1,axis=0)
    v=np.stack((dx*amount,dy*amount,np.ones_like(dx)),axis=-1)
    return v/(np.linalg.norm(v,axis=-1,keepdims=True)*2)+.5
def encode(name,tex):
    raw=cache/(name+'.png')
    Image.fromarray(np.uint8(np.clip(tex*255+.5,0,255))).save(raw)
    subprocess.run([encoder,'-ktx2','-uastc','-uastc_level','1','-max_threads','2',
        '-linear','-mipmap','-no_multithreading','-file',raw,'-output_file',out/(name+'.ktx2')],check=True)

# 144 bevelled casts projected to the centre 10×10 field. Keep plate variation
# independent of shadows. The mortar is darker and retains greater roughness.
n=1024
bake=pixels('EMIT.png',n)
height,light,warmth=bake.transpose((2,0,1))
normal=pixels('NORMAL.png',n)
ao=pixels('AO.png',n)[:,:,0]
dust=.029*noise(n,n)+.025*noise(n,110)+.022*noise(n,23)
pigment=.07+.905*light+dust
rough=.87+warmth*.065-height*.118+dust*.83
# B is the warm pigment mask here because the pavers contain no metal.
encode('casts',np.stack((pigment,rough,warmth,ao),axis=-1))
encode('relief',np.dstack((normal,height)))

# Metric trim atlas. Each inset patch has an eight-pixel repeating border.
n=496
y,x=np.mgrid[:n,:n].astype(np.float32)/n
tau=2*np.pi
atlas=np.zeros((1024,1024,4),np.float32)
surface=np.zeros_like(atlas)
def put(cell,value,rough,metal,occlusion,height,amount):
    row,col=divmod(cell,2)
    dest=np.s_[row*512:(row+1)*512,col*512:(col+1)*512]
    pad=((8,8),(8,8),(0,0))
    tex=np.stack(np.broadcast_arrays(value,rough,metal,occlusion),axis=-1)
    atlas[dest]=np.pad(tex,pad,mode='wrap')
    surface[dest]=np.pad(np.dstack((normals(height,amount),height)),pad,mode='wrap')
fine=noise(n,n)
grain=noise(n,64)
patches=noise(n,9)
# Door joinery. Narrow streaks bend around the branch scar.
scar=np.exp(-200*((x-.4)**2+.14*(y-.52)**2))
w=x+.004*np.sin(tau*y*3)+.021*scar+.003*patches+.00051*grain
lines=np.sin(w*tau*39)*.082+np.sin(w*tau*106)*.039+np.cos(w*tau*19)*.055
teak=lines+fine*.018-scar*.31+.055*patches
put(0,.805+teak,.49+.23*teak,0,.96+lines*.3,.53+.42*teak,.4)

# Interior ceramic floor, 40 cm tiles with recessed joints.
joint=np.minimum(np.abs((x*5+.5)%1-.5),np.abs((y*5+.5)%1-.5))
groove=np.clip(1.-joint/.028,0,1)
tile=rng.uniform(.923,.989,(5,5))[(y*5).astype(int),(x*5).astype(int)]
put(1,tile-.38*groove+.014*grain,.34+.37*groove+.015*fine,0,
    1-.36*groove,.8-.61*groove+.016*grain,.49)

# Enamel over steel, with scratches exposing the substrate.
scratch=np.clip((np.sin((x+.8*y)*tau*20)+.14*fine+.12*patches-1.22)*4.,0.,1.)
wear=np.maximum(scratch,np.clip(.93*grain+.33*patches-1.95,0,1))
put(2,.962-wear*.28+.016*grain,.47+.063*fine+.029*patches+wear*.12,
    .36+.61*wear,.99-wear*.16,.55-wear*.12+.013*fine,.39)

# Plain-weave cotton for the curtains and shop textiles.
u,v=np.sin(tau*x*88),np.sin(tau*y*88)
thread=.56*(u+v)+.18*u*v
put(3,.935+.061*thread+.011*fine,.91+.036*thread,0,.95+.046*thread,.51+.13*thread,.41)
encode('finishes',atlas)
encode('finishes-n',surface)
