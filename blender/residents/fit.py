"""Fit, tailor and bind a clothed character. Source coordinates are decimetres, +Z front."""
from source import *
from people import people
import sys
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from math import pi, sin,cos

names=[k.split(':')[1] for k in bones]+['eyeL','eyeR']
parents=[b['parent'].split(':')[-1] for b in bones.values()]+['Head','Head']
W=np.zeros((len(base),len(names)))
for k,rows in weights.items():
    for i,w in rows: W[i,names.index(k.split(':')[1])]=w
W/=np.maximum(.0001,W.sum(1,keepdims=True))
def rigid(bone):
    return np.eye(len(names))[names.index(bone)]
def linear(c):
    return (np.array(list(bytes.fromhex(c)))/255)**2.2
def uvmap(tile,coords):
    x,y,d=tiles[tile]
    return (np.clip(coords,.004,.996)*d+[x,8-y-d])/8

def identity(d):
    morph={'head/head-'+d.skull:.46,'asym/asym-cheek-1-l':.16,
           'asym/asym-brown-1-r':.12,'asym/asym-mouth-1-l':.115,
           'mouth/mouth-angles-up':.12,'mouth/mouth-laugh-lines-in':max(d.age,0)*.6}
    def modify(key,w): morph[key+('-incr' if w>0 else '-decr')]=abs(w)
    modify('head/head-scale-horiz',d.width)
    modify('chin/chin-width',d.jaw)
    modify('nose/nose-scale-horiz',d.nose)
    modify('nose/nose-scale-depth',d.bridge)
    modify('mouth/mouth-scale-horiz',d.mouth)
    for side in 'lr':
        modify('cheek/'+side+'-cheek-volume',d.cheek)
        modify('eyes/'+side+'-eye-scale',d.eyes)
        modify('eyes/'+side+'-eye-bag',max(d.age,0)*.52)
    v=sculpt(d.sex,d.age,d.mass,morph,d.muscle)
    # Open the upper lid in neutral and balance the jaw against the temple.
    for side in ['left','right']:
        v+=.76*target('expression/units/caucasian/eye-'+side+'-opened-up')
    chin=np.exp(-((v[:,1]-v[468,1])/.58)**2)
    v[:,0]*=1+chin*max(0,d.jaw)*.37
    mid=np.exp(-((v[:,1]-2.55)/2)**2)*np.clip((3.2-abs(v[:,0]))/.9,0,1)
    v[:,0]*=1+mid*max(d.mass,0)*.19
    v[:,2]+=mid*max(d.mass,0)*np.clip(v[:,2],0,1)*.45
    return v

def island(p,f):
    edges=np.array([(a[0],b[0]) for face in f for a,b in zip(face,face[1:]+face[:1])])
    graph=coo_matrix((np.ones(len(edges)),edges.T),shape=(len(p),len(p)))
    _,label=connected_components(graph,directed=False)
    return label==label[p[:,1].argmax()]

class Tailor:
    def __init__(self,name):
        self.name=name
        self.d=d=people[name]
        self.p=v=identity(d)
        self.J=joints(v)
        for s in 'LR': self.J['eye'+s]=v[ids(groups['joint-'+s.lower()+'-eye'])].mean(0)
        self.tree=cKDTree(v[:13380])
        self.sections=[]
        self.mask=set()
        def unit(s):
            return .7*target('expression/units/caucasian/'+s)+.3*target('expression/units/asian/'+s)
        def both(group):
            return sum(unit(group.replace('*',s)) for s in ['left','right'])
        self.expression={
            'Blink':both('eye-*-closure'),
            'Speech':unit('mouth-open')*.55+unit('mouth-parling')*.24,
            'Smile':unit('mouth-corner-puller')*.62+unit('mouth-upward-retraction')*.32,
            'Frown':both('eyebrows-*-down')*.8+unit('mouth-depression')*.28,
            'Lift':both('eyebrows-*-up')*.75}
    def skin(self,p):
        d,i=self.tree.query(p,6)
        w=1/(d+.01)**2
        return np.einsum('ij,ijk->ik',w/w.sum(1,keepdims=True),W[i])
    def add(self,p,u,fs,tile,tint,weights=None,shapes=None,sub=False):
        if not fs: return
        p=np.asarray(p)
        idx=np.array([i for f in fs for i,j in f])
        used,loops=np.unique(idx,return_inverse=True)
        tex=np.array([j for f in fs for i,j in f])
        lengths=np.array(list(map(len,fs)))
        coords=u[tex]
        uv=uvmap(tile,coords)
        if tile in skins:
            # Keep the face at native resolution. Never split a quad across UV tiles.
            subcoords=(coords-[.72,.36])/.28
            ok=np.all((subcoords>.005)&(subcoords<.995),axis=1)
            good=np.repeat(np.logical_and.reduceat(ok,np.cumsum(lengths)-lengths),lengths)
            uv[good]=uvmap(tile+'-face',subcoords[good])
        if weights is None: weights=self.skin(p)
        if isinstance(weights,str): weights=np.tile(rigid(weights),(len(p),1))
        if isinstance(tint,str): tint=np.tile(linear(tint),(len(p),1))
        self.sections.append((p[used],loops,lengths,uv,tint[idx],weights[used],
                              {key:value[used] for key,value in (shapes or {}).items()},sub))
    def garment(self):
        d=self.d
        tile=outfits[d.shirt]
        p,u,f,mask=fit('clothes/'+tile,self.p)
        top=island(p,f)
        col=np.where(top[:,None],linear(d.upper),linear(d.lower))
        self.mask.update(mask)
        x,y,z=p.T
        if self.name=='Bhide':
            hem=top&(abs(x)<2.3)
            y[hem]-=.67*np.clip((3.2-y[hem])/1.9,0,1)
            x[hem]*=1+.065*np.clip(3-y[hem],0,1)
        if self.name=='Jethalal':
            col[top&(y>5.15)]=linear('37c6e9')
        self.add(p,u,f,tile,col,sub=True)
        self.upper=p[top]
        tile=shoes[d.shoe]
        q,u,f,mask=fit('clothes/'+tile,self.p)
        self.mask.update(mask)
        self.floor=q[:,1].min()
        self.add(q,u,f,tile,'ebdfd6')
    def head(self):
        d=self.d
        v=self.p
        p,u,f,_=fit('eyes/high-poly',v)
        # The second sphere uses a transparent cornea patch. Render the iris
        # surface with its own low roughness instead of an opaque black cover.
        f=[face for face in f if not all(u[j,0]>.87 and u[j,1]<.14 for i,j in face)]
        p[:,2]+=.019
        self.add(p,u,f,'eyes','fff4ea',np.where(p[:,:1]>0,rigid('eyeL'),rigid('eyeR')))
        k='eyebrow%03d'%d.brow
        for folder,tile in [('eyebrows/'+k,k),('eyelashes/eyelashes01','lashes')]:
            p,u,f,_=fit(folder,v)
            p[:,2]+=.009
            *_,idx,w,off=garment(folder)
            shapes={m:(delta[idx]*w[:,:,None]).sum(1) for m,delta in self.expression.items()}
            self.add(p,u,f,tile,'4b3731','Head',shapes)
        p,u,f,_=fit('teeth/teeth_base',v)
        p[:,2]-=.095
        self.add(p,u,f,'plain','d5c4a1','Head',{'Speech':np.where(p[:,1:2]<v[468,1],[0,-.08,0],[0,0,0])})
        self.hairstyle()
        self.accessories()
    def hairstyle(self):
        k=hair[self.d.hair]
        p,u,f,_=fit('hair/'+k,self.p)
        x,y,z=p.T
        if self.name=='Bhide':
            y+=np.clip(z-.54,0,.64)*.20
            z-=np.clip(z-.85,0,1)*.047
        elif self.name=='Jethalal':
            y+=.11*np.clip(z,0,1)*(x+.64)
            x+=.07*np.clip(y-self.J['eyeL'][1],0,1)
        self.add(p,u,f,k,'c0aba0','Head')
    def grid(self,pts,tile,tint,bone='Head',sub=False):
        a=np.array(pts)
        h,w=a.shape[:2]
        uv=np.array([[j/(w-1),1-i/(h-1)] for i in range(h) for j in range(w)])
        fs=[[(i,i) for i in [k,k+w,k+w+1,k+1]] for k in range(w*(h-1)) if k%w<w-1]
        self.add(a.reshape(-1,3),uv,fs,tile,tint,bone,sub=sub)
    def thread(self,path,r,tint,bone='Head',tile='plain',steps=6):
        # Parallel-transport a circular trim along a fitted seam or metal frame.
        line=np.array(path)
        tangent=np.gradient(line,axis=0)
        tangent/=np.linalg.norm(tangent,axis=1,keepdims=True)
        normal=np.array([0.,0.,1.]) if abs(tangent[0,2])<.9 else np.array([1.,0.,0.])
        strip=[]
        for p,t in zip(line,tangent):
            normal=normal-normal.dot(t)*t
            normal/=max(.00001,np.linalg.norm(normal))
            b=np.cross(t,normal)
            strip.append([p+r*(cos(a)*normal+sin(a)*b) for a in np.linspace(0,2*pi,steps+1)])
        self.grid(strip,tile,tint,bone)
    def accessories(self):
        v=self.p
        d=self.d
        ex,ey,ez=self.J['eyeL']
        bridge=v[297,2]
        if 'spectacles' in d.detail:
            colour='231917'
            z=bridge-.065
            for s in [-1,1]:
                path=[]
                for a in np.linspace(0,2*pi,33):
                    dx=np.sign(cos(a))*abs(cos(a))**.55
                    dy=np.sign(sin(a))*abs(sin(a))**.62
                    path.append([s*(ex+.263*dx),ey+.146*dy-.013,z-.046*dx])
                self.thread(path,.021,colour)
                self.thread([[s*(ex+.253),ey+.03,z-.046],[s*.725,ey+.03,z-.16],[s*.802,ey+.033,ez-.65],[s*.812,ey+.01,ez-.93],[s*.801,ey-.088,ez-1]],.021,colour)
            self.thread([[x,ey+.037+.018*cos(x*16),z+.057] for x in np.linspace(-.08,.08,7)],.019,colour)
        if 'moustache' in d.detail:
            for s in (-1,1):
                for layer in range(3):
                    pts=[]
                    for a in np.linspace(0,1,5):
                        row=[]
                        for t in np.linspace(.018,1,28):
                            x=.325*(t+.052*a)-.009
                            y=v[317,1]-.019-.096*a*(1-.60*t**3)-.080*t*t+.006*sin(t*16+layer)+.023*t
                            z=v[362,2]+.026-.137*t*t+.018*sin(pi*a)+layer*.007
                            row.append([s*x,y,z])
                        pts.append(row)
                    self.grid(pts,'stubble','30201c')
    def bake(self):
        d=self.d
        self.garment()
        self.head()
        fs=[f for f in body if not all(i in self.mask for i,j in f)]
        self.add(self.p,baseUV,fs,skins[d.skin],d.tint,W,self.expression,sub=True)
        j=self.J
        # Bake a relaxed A pose into both rest joints and vertices, leaving
        # the animation host's local XYZ axes unchanged.
        transformations={k:(np.eye(3),np.zeros(3)) for k in names}
        for side,s in [('Left',1),('Right',-1)]:
            for limb,angle in [('Arm',-.49),('UpLeg',-.085)]:
                pivot=j[side+limb]
                R=Rotation.from_rotvec([0,0,angle*s]).as_matrix()
                for key in names:
                    ancestor=key
                    while ancestor and ancestor!=side+limb: ancestor=parents[names.index(ancestor)]
                    if ancestor:
                        transformations[key]=(R,pivot-R@pivot)
        R=np.array([t[0] for t in transformations.values()])
        T=np.array([t[1] for t in transformations.values()])
        joints=np.einsum('nij,nj->ni',R,np.array([j[k] for k in names]))+T
        result={}
        for index,(p,loops,lengths,uv,col,w,shapes,sub) in enumerate(self.sections):
            prefix=str(index)+'_'
            # Four normalized joint influences, matching the WebGL skinning path.
            joint=np.argsort(-w,axis=1)[:,:4]
            weight=np.take_along_axis(w,joint,axis=1)
            assert np.all(weight.sum(1)>.00001)
            weight/=weight.sum(1,keepdims=True)
            matrix=np.einsum('ij,ijkl->ikl',weight,R[joint])
            q=np.einsum('ijk,ik->ij',matrix,p)+np.einsum('ij,ijk->ik',weight,T[joint])
            for key,delta in shapes.items(): result[prefix+key]=np.einsum('ijk,ik->ij',matrix,delta)
            for side,s in [('Left',1),('Right',-1)]:
                knee=joints[names.index(side+'Leg')]
                if q[:,1].min()<knee[1]<q[:,1].max():
                    offset=q-knee
                    influence=np.exp(-np.sum((offset/[.58,.48,.54])**2,axis=1))
                    result[prefix+'Bend'+side]=influence[:,None]*[s*.019,.015,.21]
            for k,val in dict(p=q,idx=loops,n=lengths,uv=uv,c=col,b=joint,w=weight,sub=sub).items():
                result[prefix+k]=val
        floor=min(v[:,1].min() for k,v in result.items() if k.endswith('_p'))
        scale=d.height/(self.p[:13380,1].max()-floor)
        print(self.name,'height scale',scale,'floor',floor,'joints',joints[0],flush=True)
        np.savez(WORK/(self.name+'.npz'),count=len(self.sections),names=names,parents=parents,
                 joints=joints,floor=floor,scale=scale,**result)

if __name__=='__main__':
    for n in sys.argv[1:] or people: Tailor(n).bake()
