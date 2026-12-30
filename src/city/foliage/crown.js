import * as T from 'three';

// Reconstruct connected shells across Blender UV seams. The coast source
// uses separate shells for trunks, branches, tassels and each foliage mass.
function shells(g){
  const {position:p,color:c}=g.attributes, indices=g.index.array;
  const links=new Map(),parent=[];
  function root(i){while(parent[i]!==i)i=parent[i];return i}
  for(let i=0;i<p.count;i++){
    const id=p.getX(i)+'/'+p.getY(i)+'/'+p.getZ(i);
    if(!links.has(id))links.set(id,i);
    parent.push(links.get(id));
  }
  for(let t=0;t<indices.length;t+=3){
    const a=root(indices[t]);
    for(let k=1;k<3;k++)parent[root(indices[t+k])]=a;
  }
  const parts=new Map(),v=new T.Vector3();
  for(let t=0;t<indices.length;t+=3){
    const a=root(indices[t]);
    if(!parts.has(a))parts.set(a,{box:new T.Box3(),indices:[],color:new T.Color().fromBufferAttribute(c,a)});
    const part=parts.get(a);
    for(let j=t;j<t+3;j++){
      part.box.expandByPoint(v.fromBufferAttribute(p,indices[j]));
      part.indices.push(indices[j]);
    }
  }
  return Array.from(parts.values());
}

// Fine leaves use an opaque cutout and a grayscale directional texture.
// A white corner of the same sheet is reserved for the woody parts.
function leafSheet(){
  const image=document.createElement('canvas');image.width=image.height=256;
  const c=image.getContext('2d');
  let seed=369031;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let j=0;j<120;j++){
    const r=98*Math.sqrt(rand()),a=j*2.399;
    const x=128+Math.cos(a)*r,y=133+.91*Math.sin(a)*r;
    const v=114+rand()*108-y*.20;
    c.save();c.translate(x,y);c.rotate(a+rand()*.8-.4);
    c.beginPath();c.moveTo(-18,0);c.lineTo(18,0);
    c.strokeStyle='#594e3c';c.lineWidth=1.3;c.stroke();
    for(let l=-3;l<=3;l++){
      for(const sign of [-1,1]){
        let shade=Math.min(255,v+rand()*58);
        c.fillStyle='rgb('+shade+','+shade+','+(shade*.93)+')';
        c.beginPath();c.ellipse(l*6,sign*(5+rand()*5),7+rand()*6,2+rand()*3,sign*(.6+rand()*.6),0,6.284);c.fill();
      }
    }
    c.restore();
  }
  c.fillStyle='white';c.fillRect(0,0,16,16);
  return image;
}

function broadleaf(parts,source,variant){
  const pos=[],uv=[],colors=[],norm=[],ix=[];
  const p=source.attributes.position,n=source.attributes.normal;
  let seed=variant*88649;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const stem=[],crowns=[];
  for(const part of parts){
    const {box,color}=part;
    const centre=box.getCenter(new T.Vector3()),r=box.getSize(new T.Vector3()).multiplyScalar(.5);
    if(color.r>color.g&&color.r<.3){
      stem.push(part);
      const remap=new Map();
      for(const id of part.indices){
        if(!remap.has(id)){
          remap.set(id,pos.length/3);
          pos.push(p.getX(id),p.getY(id),p.getZ(id));norm.push(n.getX(id),n.getY(id),n.getZ(id));
          colors.push(...color.toArray());uv.push(.03,.97);
        }
        ix.push(remap.get(id));
      }
      continue;
    }
    crowns.push({centre,r,color});
    // Lean the outer clusters away from the crown and leave irregular gaps
    // between sprays. The shallow fifth layer masks the top from a flyover.
    const phase=rand()*6.28;
    for(let k=0;k<5;k++){
      const a=phase+k*1.571,c=Math.cos(a),s=Math.sin(a);
      const spread=k===4?0:.39,tilt=k===4?1.43:rand()*.52;
      const rx=(.84+rand()*.33)*Math.max(r.x,r.z);
      const ry=(k===4?r.z:r.y)*(1.03+rand()*.26);
      const base=pos.length/3;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const reach=spread*r.z-v*ry*Math.sin(tilt);
        pos.push(centre.x+c*rx*u-s*reach,centre.y+v*ry*Math.cos(tilt)+(k===4?.36*r.y:0),centre.z+s*rx*u+c*reach);
        const tint=(1.22+v*.43)*(k===4?1.12:1);
        colors.push(color.r*tint,color.g*tint,color.b*tint);
        norm.push(-s*.5,.866,c*.5);
        uv.push(.5+.43*u,.5+.43*v);
      }
      ix.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const mesh=new T.BufferGeometry();
  for(const [key,vals] of [['position',pos],['normal',norm],['color',colors],['uv',uv]])
    mesh.setAttribute(key,new T.Float32BufferAttribute(vals,key==='uv'?2:3));
  mesh.setIndex(ix);
  return {mesh,stem,crowns};
}

function bakeAtlasCell(c,sheet,tree,i,h,y){
  const x=i%5*192,z=Math.floor(i/5)*256,k=256/h;
  c.save();c.beginPath();c.rect(x+1,z+1,190,254);c.clip();
  c.translate(x+96,z+128+y*k);
  c.strokeStyle='#574232';c.lineCap='round';
  for(const {box} of tree.stem){
    const p=box.getCenter(new T.Vector3()),a=box.min,b=box.max;
    c.lineWidth=Math.max(1,Math.min(8,(b.x-a.x)*k*.82,(b.y-a.y)*k*.12));
    c.beginPath();c.moveTo(p.x<0?b.x*k:a.x*k,-a.y*k);c.lineTo(p.x<0?a.x*k:b.x*k,-b.y*k);c.stroke();
  }
  const tint=document.createElement('canvas');tint.width=tint.height=128;
  const t=tint.getContext('2d');
  for(const {centre:p,r,color} of tree.crowns.sort((a,b)=>a.centre.z-b.centre.z)){
    t.globalCompositeOperation='source-over';t.clearRect(0,0,128,128);
    t.drawImage(sheet,0,0,128,128);t.clearRect(0,0,9,9);
    t.fillStyle=color.clone().multiplyScalar(1.34+Math.min(p.y/h,1)*.6).getStyle();
    t.globalCompositeOperation='multiply';t.fillRect(0,0,128,128);
    t.globalCompositeOperation='destination-in';t.drawImage(sheet,0,0,128,128);t.clearRect(0,0,9,9);
    c.drawImage(tint,(p.x-1.27*r.x)*k,-(p.y+1.34*r.y)*k,2.54*r.x*k,2.68*r.y*k);
  }
  c.restore();
}

export function foliage(scene,models,frames,canopy){
  const sheet=leafSheet(),map=new T.CanvasTexture(sheet);
  const material=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,alphaTest:.38});
  const atlas=document.createElement('canvas');atlas.width=960;atlas.height=512;
  const c=atlas.getContext('2d');
  c.drawImage(canopy.image,0,0,576,256,0,0,576,256);
  for(let i=0;i<10;i++){
    const obj=scene.getObjectByName(models[i]),g=obj.geometry;
    if(i<3){
      // Blender gave each palm blade a 3 mm thickness. Keep its upper
      // surface double-sided and retain the round trunk, coconuts and ribs.
      const p=g.attributes.position,list=g.index.array,cols=new Map(),index=[];
      const line=i=>p.getX(i)+'/'+p.getZ(i);
      for(let j=0;j<p.count;j++){
        const id=line(j);
        if(!cols.has(id))cols.set(id,new Set());
        cols.get(id).add(p.getY(j));
      }
      const keep=new Uint8Array(p.count).fill(1);
      for(let j=0;j<p.count;j++){
        for(const y of cols.get(line(j))){
          if(Math.abs(y-p.getY(j)-.003)<.00002){keep[j]=0;break}
        }
      }
      for(let t=0;t<list.length;t+=3){
        const a=list[t],b=list[t+1],d=list[t+2];
        if(keep[a]&&keep[b]&&keep[d])index.push(a,b,d);
      }
      g.setIndex(index);
      obj.material=obj.material.clone();obj.material.side=T.DoubleSide;
    }else{
      const tree=broadleaf(shells(g),g,i);
      obj.geometry=tree.mesh;obj.material=material;
      bakeAtlasCell(c,sheet,tree,i,...frames[models[i]]);
    }
  }
  const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
