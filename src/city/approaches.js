// Pedestrian surfaces are compiled from road and building setbacks. These
// surfaces never change graph connectivity or the elevation of a ride.
import {shadeSurface} from './occlusion'
import * as T from 'three'
import {Tile,solid} from '../roads/batch'
export function approaches(base,plots,soil){
 const paths=new Tile(),m=paths.get(0);
 const material=new T.MeshLambertMaterial({map:soil,side:T.DoubleSide,vertexColors:true});
 shadeSurface(material);
 const p=(x,z,y)=>({x,y,z});
 for(const site of plots){
   const [[x,z],[u,v]]=site.axis;
   const length=Math.hypot(x-u,z-v);
   for(const [group,color,h] of [[site.outer,site.hard?0x928e85:0xbfa98c,1.99],[site.path,site.hard?0xb4a994:0xd8c4a3,2.005]]){
     for(const [ax,az,bx,bz,cx,cz] of group){
       const count=m.pos.length/3;
       m.triangle(p(ax,az,h),p(bx,bz,h),p(cx,cz,h),color);
       for(let i=count;i<count+3;i++){m.uv[i*2]=m.pos[3*i]/6;m.uv[i*2+1]=m.pos[i*3+2]/6}
     }
   }
   if(length<48)continue;
   // Path edging and alternating capped bollards at long entrances.
   for(let d=24;d<length-14;d+=4){
     const rx=(v-z)/length,rz=(x-u)/length;
     const q={x:x-rz*d,z:z+rx*d,nx:rx,nz:rz,y:2};
     for(const side of [-1,1]){
       const a=side*2.48,px=q.x+a*rx,pz=q.z+a*rz;
       const fits=site.outer.some(([ax,az,bx,bz,cx,cz])=>{
         const r=(px-ax)*(bz-az)-(pz-az)*(bx-ax);
         const s=(px-bx)*(cz-bz)-(pz-bz)*(cx-bx);
         const t=(px-cx)*(az-cz)-(pz-cz)*(ax-cx);
         return Math.min(r,s,t)>=0||Math.max(r,s,t)<=0
       });
       if(!fits)continue;
       solid(m,q,a,.33,0,.18,.74,.18,0x565358);
       solid(m,q,a,.6,0,.19,.09,.19,site.hard?0xffb728:0xf5ebe0);
     }
   }
 }
 const group=paths.finish([material],false);group.name='Public forecourts';base.add(group);
}
