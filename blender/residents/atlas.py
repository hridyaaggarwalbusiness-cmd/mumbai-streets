"""Compile shared game textures. The face island has its own higher density tile."""
from source import *
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
import subprocess
from concurrent.futures import ThreadPoolExecutor

dest=Path('public/life')
def img(path,size=512):
    return Image.open(path).convert('RGBA').resize((size,size),Image.Resampling.LANCZOS)
def rgb(values):
    return Image.fromarray(np.clip(values,0,255).astype('uint8'))
def one(folder,pattern): return next((SYSTEM/folder).glob(pattern))
atlas=Image.new('RGBA',(4096,4096),'white')
normal=Image.new('RGB',atlas.size,(128,128,255))
orm=Image.new('RGB',atlas.size,(255,169,0))
rng=np.random.default_rng(971)

def publish(key,image,rough,n=None,ao=None,metal=0):
    x,y,d=tiles[key]
    dim=d*512
    xy=x*512,y*512
    if n is not None: normal.paste(n,xy)
    shade=Image.new('RGB',(dim,dim),(255,rough,metal))
    if ao is not None: shade=Image.merge('RGB',(ao,*shade.split()[1:]))
    orm.paste(shade,xy)
    atlas.paste(image,xy)
def tangent(h):
    dy,dx=np.gradient(h)
    n=np.stack([-dx,dy,np.ones_like(dx)],axis=2)
    return rgb(127.5+127.5*n/np.linalg.norm(n,axis=2,keepdims=True))

for k in skins:
    src=Image.open(one('skins/'+k,'*diffuse*.png')).convert('RGB')
    for face in [False,True]:
        a=src
        if face:
            w=src.width
            a=a.crop(tuple(round(x*w) for x in [.72,.36,1,.64]))
        a=a.resize((512,512),Image.Resampling.LANCZOS)
        h=np.asarray(a.convert('L'),float)
        pores=rng.normal(0,.055,h.shape)+.009*(h-gaussian_filter(h,3))
        occlusion=rgb(248+np.minimum(0,h-gaussian_filter(h,9))*.71)
        publish(k+('-face' if face else ''),a,161,tangent(pores),occlusion)
for k in hair:
    image=img(one('hair/'+k,'*diffuse*.png'))
    a=np.array(image)
    a[:,:,3]=np.minimum(a[:,:,3].astype(float)*1.7,255)
    publish(k,rgb(a),138,tangent(.006*a[:,:,0]))
for num in brows:
    k='eyebrow%03d'%num
    publish(k,img(one('eyebrows/'+k,'*.png')),175)
publish('eyes',img(SYSTEM/'eyes/materials/brown_eye.png').convert('RGB'),65)
publish('lashes',img(one('eyelashes/eyelashes01','*.png')),135)

for k in outfits+shoes:
    folder=SYSTEM/'clothes'/k
    size=512*tiles[k][2]
    a=img(next(folder.glob('*diffuse*.png')),size).convert('RGB')
    n=next(folder.glob('*normal*.png'),None)
    ao=next(folder.glob('*ao*.png'),None)
    if k in outfits:
        # Preserve the weave, pockets and fly. Garment colour is supplied by the vertex layer.
        y,x=np.indices((size,size))
        h=np.asarray(a.convert('L'),float)
        printmask=h-gaussian_filter(h,5)
        h=231+printmask*.38+8*np.cos(x*2.7)*np.sin(y*2)+rng.normal(0,4,h.shape)
        if k.endswith('03'): h-=24*((x%31)<3)
        a=rgb(h).convert('RGB')
    publish(k,a,203 if k in outfits else 147,img(n,size).convert('RGB') if n else None,
        img(ao,size).convert('L').point(lambda x:94+x*.63) if ao else None)

y,x=np.indices((512,512))
for k in ['cotton','dots','brocade','plaid','ikat','stripe','floral','silk','trim','stubble','gold','plain']:
    h=np.sin(2.9*x)*np.cos(2.9*y)+rng.normal(0,.36,x.shape)
    u=x%64-32
    v=y%64-32
    d=np.hypot(u,v)
    theta=np.arctan2(v,u)
    if k=='stubble':
        a=np.empty((512,512,4))
        a[:,:,:3]=(143+28*np.sin(.84*x+.12*y)+18*h)[:,:,None]
        a[:,:,3]=np.clip(270-300*(y/512)**5+80*h,0,255)
        publish(k,rgb(a),169,tangent(h*.145))
    elif k in ('gold','plain'):
        publish(k,Image.new('RGB',x.shape,'white'),85 if k=='gold' else 142,metal=216 if k=='gold' else 0)
    else:
        pattern={'cotton':0,'dots':(d<5)*.65,'brocade':(np.abs(d-13-7*np.cos(6*theta))<2)*.63,
            'plaid':(abs(u)<6)*.35+(abs(v)<6)*.4,'ikat':((abs(u)+v)%16<6)*.48,
            'stripe':(v>5)*.52,'floral':(d<12+8*np.cos(5*theta))*.57,
            'silk':.12*np.sin(x/11)**2,'trim':((abs(u)+abs(v))%17<6)*.52}[k]
        publish(k,rgb((242+10*h)*(1-pattern)).convert('RGB'),152 if k in ('silk','trim') else 201,tangent(.082*h+.44*pattern))

def encode(job):
    name,sheet,args=job
    path=WORK/(name+'.png')
    sheet.save(path,compress_level=1)
    subprocess.run(['basisu','-file',str(path),'-output_file',str(dest/(name+'.ktx2')),'-ktx2','-mipmap','-max_threads','2',*args],check=True)
with ThreadPoolExecutor(2) as pool:
    list(pool.map(encode,[('cottons',atlas,['-q','196','-comp_level','1']),
         ('relief',normal.resize((2048,2048)),['-uastc','-uastc_level','0','-linear']),
         ('surface',orm.resize((1024,1024)),['-linear','-q','180','-comp_level','1'])]))
