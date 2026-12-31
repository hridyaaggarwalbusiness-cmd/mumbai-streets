"""Survey-space modular masonry, lathe and ornamental railing tools."""
from math import pi, sin, cos
from mathutils import Vector
from collections import defaultdict
from functools import lru_cache
import bpy

S=.03
def site(p):
    x,y,z=p
    return (x*S,-z*S,(y-1)*S)

@lru_cache(None)
def tint(c):
    if isinstance(c,str): c=int(c.lstrip('#'),16)
    return tuple(((c>>n)&255)/255 for n in (16,8,0))+(1.,)

class Kit:
    def __init__(self):
        self.parts=defaultdict(lambda:([],[],[],[]))
        self.signs=[]
        self.instances=[]
        self.part('site')

    def part(self,name,lod=1):
        self.key=(name,lod)
        self.frame()

    def frame(self,x=0,z=0,r=0,y=0):
        self.x,self.z,self.r,self.y=x,z,r,y
        self.cs,self.sn=cos(r),sin(r)

    def pt(self,x,y,z):
        return self.x+x*self.cs-z*self.sn,self.y+y,self.z+x*self.sn+z*self.cs

    def shape(self,points,polys,c,mat,bevel=0,smooth=False):
        v,f,colors,smoothing=self.parts[(*self.key,mat,round(bevel,2))]
        base=len(v)
        v.extend(site(self.pt(*p)) for p in points)
        for i,poly in enumerate(polys):
            f.append(tuple(base+j for j in poly))
            colors.extend(tint(c)*len(poly))
            smoothing.append(bool(smooth and (smooth==True or i<smooth)))

    def face(self,points,c,mat='plaster'):
        p=list(points)
        self.shape(p,[range(len(p))],c,mat)

    def box(self,x,y,z,w,h,d,c,mat='plaster',bevel=0,ry=0):
        a,b=cos(ry),sin(ry)
        p=[(x+i*w*a/2-j*d*b/2,t,z+j*d*a/2+i*w*b/2)
           for t in (y,y+h) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
        self.shape(p,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],
                   c,mat,min(bevel,min(w,h,d)*.42))

    def rod(self,a,b,r,c,mat='metal',n=8,r2=None):
        self.sweep([a,b],[r,r if r2 is None else max(r2,.001)],c,mat,n,False)

    def path(self,points,r,c,mat='metal',n=6,closed=False):
        pts=list(points)
        if len(pts)>1 and pts[0]==pts[-1]:pts.pop();closed=True
        self.sweep(pts,[r]*len(pts),c,mat,n,closed)

    def sweep(self,pts,radii,c,mat,n,closed):
        # Parallel-transport frames along the sampled ironwork curves.
        p=list(map(Vector,pts))
        m=len(p)
        if m<2:return
        rings=[];polys=[];u=None
        for i,q in enumerate(p):
            t=(p[(i+1)%m if closed else min(m-1,i+1)]-p[i-1 if closed else max(0,i-1)]).normalized()
            if u is None or abs(u.dot(t))>.995:u=t.orthogonal().normalized()
            else:u=(u-t*t.dot(u)).normalized()
            v=t.cross(u)
            for j in range(n):
                a=j*2*pi/n
                rings.append(q+(u*cos(a)+v*sin(a))*radii[i])
            if i<m-1 or closed:
                a=i*n;b=((i+1)%m)*n
                for j in range(n):
                    l=(j+1)%n
                    polys.append((a+j,a+l,b+l,b+j))
        sides=len(polys)
        if not closed:polys.extend([list(reversed(range(n))),list(range(n*(m-1),n*m))])
        self.shape(rings,polys,c,mat,smooth=sides)

    def ball(self,x,y,z,rx,ry,rz,c,mat='stone',n=10):
        p=[(x,y-ry,z),(x,y+ry,z)];f=[]
        m=max(3,n//2)
        for i in range(1,m):
            a=i*pi/m-pi/2
            for j in range(n):
                b=j*2*pi/n
                p.append((x+rx*cos(a)*cos(b),y+ry*sin(a),z+rz*cos(a)*sin(b)))
                q=2+(i-1)*n+j;t=2+(i-1)*n+(j+1)%n
                if i==1:f.append((0,q,t))
                if i==m-1:f.append((q,1,t))
                else:f.append((q,q+n,t+n,t))
        self.shape(p,f,c,mat,smooth=True)

    def sign(self,text,x,y,z,w,h,bg='1c474a',fg='fff3d0',ry=0):
        self.signs.append([*self.key,text,*self.pt(x,y,z),w,h,bg,fg,self.r+ry])

    def instance(self,kind,x,y,z,w,h,d,c,mat='metal',ry=0):
        self.instances.append([*self.key,kind,*self.pt(x,y,z),w,h,d,c,mat,self.r+ry])

    def assemble(self):
        # Retain editable modifier stacks in the source file. One material
        # per finish, shared by all radial sweeps, masonry and turned parts.
        for (name,lod,mat,bevel),(v,f,colors,smoothing) in self.parts.items():
            key=f'{name}__{lod}__{mat}'
            mesh=bpy.data.meshes.new(key)
            mesh.from_pydata(v,[],f)
            mesh.update()
            col=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='CORNER')
            col.data.foreach_set('color_srgb',colors)
            mesh.polygons.foreach_set('use_smooth',smoothing)
            uv=mesh.uv_layers.new(name='Metres')
            coords=[]
            repeat=1.44 if mat=='paving' else 1.8
            for poly in mesh.polygons:
                a,b,c=map(abs,poly.normal)
                for i in poly.vertices:
                    x,y,z=v[i]
                    u,w=(x,-y) if c>=max(a,b) else (x,z) if b>=a else (-y,z)
                    if mat=='canopy':
                        j=i%11
                        t=(j-1)*pi/5
                        coords.extend((.5+.5*cos(t),.5+.5*sin(t)) if j else (.5,.5))
                    else:
                        coords.extend((u/repeat,w/repeat))
            uv.data.foreach_set('uv',coords)
            obj=bpy.data.objects.new(key,mesh)
            bpy.context.scene.collection.objects.link(obj)
            material=bpy.data.materials.get(mat)
            if not material:
                material=bpy.data.materials.new(mat);material.use_nodes=True
                tree=material.node_tree
                color=tree.nodes.new('ShaderNodeVertexColor')
                color.layer_name='Tint'
                tree.links.new(color.outputs[0],tree.nodes['Principled BSDF'].inputs[0])
            mesh.materials.append(material)
            if bevel:
                mod=obj.modifiers.new('Edge radius','BEVEL')
                mod.width=S*bevel;mod.segments=2 if bevel>=.55 else 1
                mod.harden_normals=True
                norm=obj.modifiers.new('Planar normals','WEIGHTED_NORMAL');norm.keep_sharp=True
