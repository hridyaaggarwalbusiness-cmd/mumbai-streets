import * as T from 'three';
import {offset} from './alignment.js';
import {solid,tube} from './batch.js';
import {random} from './materials.js';

export function signAtlas(plan) {
  const names=[...new Set(plan.edges.flatMap(e=>[e.name,'L '+e.name,'R '+e.name]))];
  const ahead=(node,arm,p)=>{
    let best=Infinity,choice=arm.edge.name;
    for(const id of node.edges){
      if(id===arm.edge.id)continue;
      const e=plan.edges[id],q=plan.sample(id,e.a===node.id?12:e.length-12);
      const dx=q.x-node.x,dz=q.z-node.z;
      const difference=Math.atan2(dx*p.nx+dz*p.nz,dz*p.nx-dx*p.nz);
      const score=Math.abs(difference)+(e.width<7?.35:0);
      if(score<best){best=score;choice=(Math.abs(difference)<.51?'':difference>0?'L ':'R ')+e.name}
    }
    return choice
  };
  const rows=Math.ceil(names.length/4);
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=rows*96;
  const c=canvas.getContext('2d');
  names.forEach((name,i)=>{
    c.save();
    c.translate(i%4*512,Math.floor(i/4)*96);
    c.fillStyle=name.includes('slip')||name.includes('Flyover')?'#235286':'#07574d';
    c.fillRect(0,0,512,96);
    c.fillStyle=c.strokeStyle='#fdfae0';
    c.lineWidth=4;
    c.strokeRect(5,5,502,86);
    c.lineWidth=9;
    c.lineCap='round';
    c.save();c.translate(48,48);c.rotate(name.startsWith('L ')?-Math.PI/2:name.startsWith('R ')?Math.PI/2:0);c.translate(-48,-48);
    c.beginPath();c.moveTo(48,72);c.lineTo(48,26);
    c.moveTo(25,47);c.lineTo(48,24);c.lineTo(71,47);c.stroke();c.restore();
    c.font='bold 44px Arial,sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(name.replace(/^[LR] /,""),289,51,404);
    c.restore();
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const material=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x303636,roughness:.54});
  function sign(tile,p,node,arm,w){
    const name=ahead(node,arm,p);
    const i=names.indexOf(name),size=Math.min(4.25,w*.79),x=w+.58,y=5.42;
    const m=tile.get(2);
    tube(m,offset(p,x,.16,-.21),offset(p,x,y+.1,-.21),.095,0x626460,8);
    tube(m,offset(p,x,y,-.21),offset(p,x-size,y,-.21),.1,0x565457,8);
    const a=x-size+.16,b=x+.16,h=size*96/1024;
    solid(m,p,(a+b)/2,y,-.01,size,h*2,.12,0x707578);
    tile.get(9).quad(offset(p,b,y-h,.068),offset(p,a,y-h,.068),offset(p,a,y+h,.068),offset(p,b,y+h,.068),
      0xffffff,(i%4)*.25,1-(Math.floor(i/4)+1)/rows,.25,1/rows);
  }
  return {material,sign};
}

function signal(tile,p,w){
  const x=w+.44,m=tile.get(2);
  const axis=Math.abs(p.nz)>Math.SQRT1_2?2:0;
  tube(m,offset(p,x,.15),offset(p,x,4.2),.088,0x494546,8);
  for(let i=0;i<7;i++)tube(m,offset(p,x,.19+i*.26),offset(p,x,.455+i*.26),.107,i%2?0x33312b:0xe8ac3d,8);
  solid(m,p,x,3.46,.15,.61,1.52,.26,0x1f2320);
  for(let i=0;i<3;i++){
    const y=3.02+i*.44,light=i===1?m:tile.get(4+axis+(i===2?1:0));
    const centre=offset(p,x,y,.297);
    for(let k=0;k<10;k++){
      const point=j=>offset(p,x+.172*Math.cos(j*Math.PI/5),y+.172*Math.sin(j*Math.PI/5),.298);
      light.triangle(centre,point(k+1),point(k),i===1?0x553814:0xffffff);
    }
    solid(m,p,x,y+.189,.37,.42,.037,.29,0x232320);
  }
}

export function crossing(tile,arm,node,sign) {
  if(node.y>4||arm.fork||arm.edge.width<6)return;
  const p=arm.outward(arm.trim+1.64),w=arm.w;
  const paint=tile.get(3);
  if(node.signal){
    signal(tile,p,w);
    const n=Math.floor((2*w-1)/.94);
    const a=arm.outward(arm.trim+.16),b=arm.outward(arm.trim+3.35);
    for(let i=0;i<n;i++){
      const x=(i-n*.5+.5)*.94;
      paint.strip(a,b,x-.225,.008,x+.225,.008,0xbbb7a5);
    }
    paint.strip(arm.outward(arm.trim+4.2),arm.outward(arm.trim+4.53),.22,.009,w-.2,.009,0xd7d4c3);
  }
  if(w>=6&&arm.edge.length>110&&node.id%3!==2)sign(tile,arm.outward(arm.trim+12),node,arm,w);
}

const line=(tile,a,b,x,w,col)=>tile.get(3).strip(a,b,x-w/2,.008,x+w/2,.008,col);
export function stripes(tile,edge,a,b) {
  const w=edge.width/2;
  if(w<3.2)return;
  for(let s of [-1,1]){
    if(w>=4.9)line(tile,a,b,s*(w-.43),.102,0xbbb8a2);
    if(w>=7.5)line(tile,a,b,s*.135,.096,edge.elevated?0xebd095:0xd9b15f);
  }
  // Short stretches of paint follow the original polyline exactly, including
  // kinks near the slip-road throats where a single tangent would float.
  const lanes=w>10?3:w>=7.45?2:1, step=w<4?6:9;
  for(let s=Math.floor(a.s/step)*step;s<b.s;s+=step){
    const lo=Math.max(a.s,s),hi=Math.min(b.s,s+step*.36);
    if(lo>=hi)continue;
    const from=edge.at(lo),to=edge.at(hi);
    if(lanes===1)line(tile,from,to,0,.12,0xbcb8a5);
    else for(let i=1;i<lanes;i++)for(let dir of [-1,1])
      line(tile,from,to,(w-.4)*i/lanes*dir,.12,0xc9c5b1);
  }
}

function patch(batch,p,x,z,w,h,colour,rand){
  const q=offset(p,x,.005,z);
  const vertices=Array.from({length:14},(_,i)=>{
    const angle=i*Math.PI/7;
    return offset(p,x+Math.cos(angle)*w*(rand()*.25+.75),.005,z+Math.sin(angle)*h*(rand()*.25+.75));
  });
  vertices.forEach((a,i)=>batch.triangle(q,a,vertices[(i+1)%vertices.length],colour));
}

export function maintenance(tile,road,s,index){
  const rand=random(917+road.edge.id*14787+index*4319);
  const p=road.at(s),w=road.edge.width/2,side=rand()<.5?1:-1,x=side*(w-.27);
  const paint=tile.get(3),m=tile.get(2);
  if(road.edge.elevated){
    for(const sign of [-1,1]){
      solid(m,p,sign*(w+.42),.8,0,.097,.42,.12,0x636466);
      solid(m,p,sign*(w+.17),.47,0,.062,.183,.15,0xfbb532);
    }
    if(index%4===1)paint.strip(road.at(s-.039),road.at(s+.039),-w,.007,w,.007,0x544944);
    return;
  }
  if(index%2===0){
    paint.strip(road.at(s-.418),road.at(s+.418),x-.186,.005,x+.186,.005,0x201e1d);
    for(let i=-5;i<=5;i++)paint.strip(road.at(s+i*.069-.017),road.at(s+i*.069+.017),x-.19,.011,x+.19,.011,0x5b5451);
  }
  if(index%5===2){
    const dx=side*w*.53;
    tube(m,offset(p,dx,.003),offset(p,dx,.018),.341,0x312e2d,18);
    for(let i=0;i<18;i++){
      const pt=k=>offset(p,dx+.344*Math.cos(k*Math.PI/9),.016,.344*Math.sin(k*Math.PI/9));
      paint.triangle(offset(p,dx,.016),pt(i),pt(i+1),0x585452);
    }
    for(let i=-4;i<=4;i++){
      const t=i*.059,l=Math.sqrt(.078-t*t);
      paint.strip(road.at(s+t-.008),road.at(s+t+.008),dx-l,.022,dx+l,.022,0x292629);
    }
  }else if(index%4===0){
    patch(paint,p,x*.68,.3,.35+rand()*.26,.4+rand()*.81,0x43413f,rand);
  }
  if(index%3===2){
    const dx=x*.79;
    for(let i=0;i<4;i++){
      const t=rand()*.22;
      paint.quad(offset(p,dx-t,.009,i*.32),offset(p,dx+.021-t,.009,i*.32),
        offset(p,dx+.08,.009,(i+1)*.32),offset(p,dx+.055,.009,(i+1)*.32),0x423c39);
    }
  }
  // Project scuffs onto the local ribbon, including its grade and curvature.
  // One transparent batch per nearby detail cell, four stains in the atlas.
  const cell=(index+road.edge.id)%4;
  const centre=cell===1?x*.77:side*w*(.27+.29*rand());
  const width=Math.min((cell===1?.2:.46)*w,cell===3?1.66:1.16);
  const len=cell===3?2.54:1.16;
  const A=road.at(s-len),B=road.at(s+len),L=centre-width*.5,R=centre+width*.5;
  tile.get(10).quad(offset(A,L,.006),offset(A,R,.006),offset(B,R,.006),offset(B,L,.006),
    0xffffff,(cell%2)*.5+.01,cell<2?.51:.01,.48,.48);
  // Small dry leaves against the gutter.
  for(let i=0;i<14;i++){
    const a=side*(w-.07-.37*rand()**2),z=rand()*7-3.5;
    paint.triangle(offset(p,a,.012,z),offset(p,a+.047,.012,z+.043),
      offset(p,a-.014,.012,z+.092),[0x846444,0x6a5340,0xb49a55,0x9b724b][i%4]);
  }
}

export function kerbPaint(tile,edge,a,b) {
  const w=edge.width/2;
  if(edge.kind==='gully')return;
  const paint=tile.get(3);
  const pitch=edge.elevated?1.8:.85;
  const count=Math.max(1,Math.round((b.s-a.s)/pitch));
  const h=edge.elevated?.38:.15;
  const white=edge.kind==='coast'||edge.kind==='highway';
  for(let i=0;i<count;i++){
    const A=edge.at(a.s+(b.s-a.s)*i/count),B=edge.at(a.s+(b.s-a.s)*(i+1)/count);
    const col=Math.round(A.s/pitch)%2?(white?0xccc2a9:0xdca13e):0x393633;
    for(const sign of [-1,1]){
      if(edge.id===168&&sign<0&&B.s>82.6&&A.s<91.4)continue;
      const lateral=sign*(w-.004);
      if(edge.elevated)paint.strip(A,B,sign*(w+.08),.145,sign*(w+.15),h,col);
      else{
        paint.strip(A,B,lateral,.002,lateral,h,col);
        paint.strip(A,B,lateral,h+.002,lateral+.18*sign,h+.002,col);
      }
    }
  }
}
