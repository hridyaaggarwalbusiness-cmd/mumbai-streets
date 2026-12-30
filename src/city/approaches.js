// Landmark paving follows the setbacks clipped against roads, rail and water.
import {shadeSurface} from './occlusion'
import {sheet,pbr} from './surfaces'
import * as T from 'three'
import {Tile,solid} from '../roads/batch'

const palette={
 market:[0xb69679,0xdab791],station:[0xaaaaa6,0xb9b4a0],society:[0xb59d89,0xbd9375],
 naral:[0xb5b1a5,0xe0dad2],crescent:[0xa89079,0xc7946d],mill:[0x896c57,0x9a9085],
 chapel:[0xcf9470,0xd9b48a],wharf:[0x838281,0x706f71],campus:[0x868d5a,0xbf9472],
 depot:[0x86868a,0xb6afa4],rise:[0x957766,0xada199],creek:[0x977e69,0xb38d65]
};
export function approaches(base,plots,soil){
 const flagstones=shadeSurface(new T.MeshStandardMaterial({map:sheet('paving-c',true),
   ...pbr('paving',.71),roughness:.89,vertexColors:true,side:T.DoubleSide}));
 const grit=shadeSurface(new T.MeshLambertMaterial({map:soil,side:T.DoubleSide,vertexColors:true}));
 const edging=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const p=(x,z,y)=>({x,y,z});
 for(const site of plots){
   const tile=new Tile(),m=tile.get(2);
   const [[x,z],[u,v]]=site.axis,name=site.name;
   const length=Math.hypot(x-u,z-v),rx=(v-z)/length,rz=(x-u)/length;
   const [outside,inside]=palette[name];
   const industrial=['mill','wharf','depot','rise'].includes(name);
   for(const [group,color,h,gravel] of [[site.outer,outside,1.99,industrial||name==='campus'||name==='creek'],
       [site.path,inside,2.005,name==='wharf']]){
     const g=tile.get(gravel?0:1);
     const pitch=gravel?5:name==='naral'?10:4.2;
     for(const [ax,az,bx,bz,cx,cz] of group){
       const count=g.pos.length/3;
       g.triangle(p(ax,az,h),p(bx,bz,h),p(cx,cz,h),color);
       for(let i=count;i<count+3;i++){
         const dx=g.pos[3*i]-x,dz=g.pos[i*3+2]-z;
         g.uv[i*2]=(dx*rx+dz*rz)/pitch;
         g.uv[i*2+1]=(dz*rx-dx*rz)/pitch;
       }
     }
   }
   function insideBed(px,pz){
     return site.outer.some(([ax,az,bx,bz,cx,cz])=>{
       const r=(px-ax)*(bz-az)-(pz-az)*(bx-ax);
       const s=(px-bx)*(cz-bz)-(pz-bz)*(cx-bx);
       const t=(px-cx)*(az-cz)-(pz-cz)*(ax-cx);
       return Math.min(r,s,t)>=0||Math.max(r,s,t)<=0
     });
   }
   // Leave the centre open. Gate markers, loading paint and stone borders
   // use separate intervals, measured from the kerb end of the approach.
   const step=industrial?5.2:name==='campus'?4.8:3;
   for(let d=length-14;d>20;d-=step){
     const q={x:x-rz*d,z:z+rx*d,nx:rx,nz:rz,y:2};
     for(const side of [-1,1]){
       const a=side*(site.half+.17),px=q.x+a*rx,pz=q.z+a*rz;
       if(!insideBed(px,pz))continue;
       if(industrial){
         if(name==='mill'&&side>0)continue;
         const paint=name==='depot'?0xe6dcb7:0xe7aa37;
         solid(m,q,a,.013,0,.13,.01,2.35,paint);
         if((length-d<17||name==='wharf'&&length-d<35)){
           solid(m,q,a,.32,0,.22,.67,.22,0x434347);
           solid(m,q,a,.5,0,.23,.094,.23,paint);
         }
       }else if(name==='naral'||name==='campus'){
         solid(m,q,a,.045,0,.23,.11,step-.08,name==='naral'?0x605d59:0x8b5745);
       }else if(name==='creek'&&length-d<25){
         solid(m,q,a,.36,0,.17,.75,.17,0x77503b);
         solid(m,q,a,.64,0,.19,.07,.19,0xc69766);
       }
     }
   }
   const group=tile.finish([grit,flagstones,edging],false);
   group.name='Entrance / '+name;
   base.add(group);
 }
}
