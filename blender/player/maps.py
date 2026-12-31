"""Build a colour, normal and packed ORM set from interchangeable UV tiles."""
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
np.random.seed(22)
N=1024
y,x=np.mgrid[:N,:N].astype('f')*640/N
def tex(k,part,v=8):
 path=f'Assets/Avatars/Adults/Male_Adult_{v:02d}/Textures/m{14 if v==8 else 22:03d}_{part}_{k}.tga'
 return np.array(Image.open(path).resize((N,N),Image.Resampling.LANCZOS),dtype='f')
def save(k,a):Image.fromarray(np.uint8(np.clip(a,0,255))).save(k+'.png',compress_level=1)
def mix(a,b,t):return a+(b-a)*t[...,None]
def smooth(t):return np.clip(t,0,1)
for k in ('head','body'):
 c=tex('color',k)
 n=tex('normal',k)
 s=tex('specular',k)
 if k=='head':
  # Dark auburn hair, neutral warm skin, stronger jaw and cheek stubble.
  d=np.abs(x-320)
  beard=smooth((y-267+.58*d)/24)*smooth((352-y-.25*d)/26)*smooth((132-d)/16)
  beard*=smooth((np.hypot(d,(y-260)*1.5)-28)/12)
  whisker=smooth((y-231-.19*d)/5)*smooth((255-y+.08*d)/6)*smooth((43-d)/12)
  hair=smooth((138-c[...,0])/65)*smooth((240-y)/30)
  c=mix(c,c*[.80,.71,.63],smooth((480-y)/10))
  c=mix(c,c*[.40,.45,.56],hair)
  br=np.maximum(.51*whisker,.46*beard)
  c=mix(c,np.array([37,21,12]),br*(.94+np.random.normal(0,.33,x.shape)))
  iris=smooth((11-np.hypot(x-168,y-597))/2)
  c=mix(c,c*[.62,.42,.33],iris)
  # Tapered lash fringe following the upper eyelid UV arc.
  lashX=(d-44)/20
  arc=173+7*lashX*lashX
  fringe=1.45+2.45*np.maximum(0,np.cos(4*x-.61*y))**3
  lashes=smooth((fringe-np.abs(y-arc))/.9)*smooth((1-np.abs(lashX))/.18)
  c=mix(c,c*[.36,.34,.34],lashes)
  rough=166-.43*s[...,0]-82*smooth((y-542)/5)
 else:
  jeans=(y<276)&(np.abs(x-320)>125)
  for v,b in zip((c,n,s),('color','normal','specular')):v[jeans]=tex(b,k,17)[jeans]
  shirt=(c[...,2]>c[...,0]*1.045)&(~jeans)&~((y>567)&(np.abs(x-320)<42))
  weave=1.+np.random.normal(0,.03,x.shape)
  for axis in (x,y):
   t=(axis%31)
   weave*=1.-.16*(t<9)+.26*((t>12)&(t<13.5))-.24*((t>25)&(t<27))
  c[shirt]=(c*[1.14,.48,.26]*weave[...,None])[shirt]
  skin=(y>461)&(np.abs(x-320)>126)&(c[...,0]>c[...,2]*1.15)
  c[skin]*=[.8,.71,.63]
  rough=211-.45*s[...,0]-44*skin
 n[...,1]=255-n[...,1]
 l=c.mean(axis=2)
 ao=246+np.minimum(0,l-gaussian_filter(l,7))*.64
 save(k+'Color',c);save(k+'Normal',n);save(k+'ORM',np.stack((ao,rough,0*x),axis=-1))
a=tex('color','opacity');a[...,:3]*=[.4,.45,.56];save('hair',a)
