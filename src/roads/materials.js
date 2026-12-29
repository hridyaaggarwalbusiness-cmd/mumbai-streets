import * as T from 'three';

export function random(seed){
  return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function canvas(w,h,paint,wrap=T.RepeatWrapping) {
  const sheet=document.createElement('canvas');
  sheet.width=w;
  sheet.height=h;
  paint(sheet.getContext('2d'),w,h);
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=wrap;
  map.anisotropy=4;
  return map;
}

// The original map contains a faded centre line and a white kerb on both
// sides. Use its unpainted lane interiors as a seamless, world-space base
// so the new lane paint can follow any road width through the network.
function surface(image) {
  return canvas(1024,2048,(c,w,h)=>{
    c.drawImage(image,0,0,w,h);
    for(const x of [0,w*.47,w*.92]){
      c.drawImage(image,.69*image.width,0,.08*image.width,image.height,x,0,w*.08,h);
    }
  },T.MirroredRepeatWrapping);
}

function paving() {
  return canvas(512,512,(c,w,h)=>{
    const rand=random(6427);
    c.fillStyle='#766659';
    c.fillRect(0,0,w,h);
    for(let row=0;row<16;row++){
      for(let col=-1;col<8;col++){
        const shade=151+rand()*32-((row%8===0||row%8===7)?18:0);
        const x=col*64+(row%2)*32,y=row*32;
        c.fillStyle='rgb('+shade+','+(shade-9)+','+(shade-15)+')';
        c.fillRect(x+.9,y+.8,62.3,30.4);
        c.fillStyle='#fceedd5f';
        c.fillRect(x+.9,y+.8,62.3,1.3);
        c.fillStyle='#3c2d282b';
        c.fillRect(x+60,y+1,3,30.4);
      }
    }
    for(let i=0;i<38000;i++){
      c.fillStyle=i%2?'#21151021':'#fbf1e523';
      c.fillRect(rand()*w,rand()*h,2.3*rand(),2.3*rand());
    }
  });
}

export function roadMaterials(IMG) {
  const normalMap=new T.Texture(IMG.asphaltNormal);
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
  normalMap.repeat.set(2,4);
  normalMap.needsUpdate=true;
  const matte=options=>new T.MeshStandardMaterial({
    vertexColors:true,roughness:.89,...options
  });
  const road=matte({map:surface(IMG.roadway),normalMap,normalScale:new T.Vector2(.31,.31)});
  const tile=matte({map:paving()});
  const stone=matte({side:T.DoubleSide,roughness:.83});
  // Polygon offset is needed under the shallow grazing angles of driver view.
  const paint=matte({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const bulbs=[0x19352d,0xb23d21,0x19352d,0xb23d21,0xfce7ae].map(color=>
    new T.MeshStandardMaterial({color,emissive:color,roughness:.44}));
  return [road,tile,stone,paint,...bulbs];
}

// Two staggered phases and a short all-red clearance at each change.
export function green(heading,time) {
  const phase=Math.abs(Math.sin(heading))>Math.SQRT1_2?12:0;
  return (time+phase)%24<10.5;
}
export function lightCycle(mats,time,weather) {
  const night=weather===9;
  mats[0].roughness=night?.32:.93;
  mats[1].roughness=night?.54:.86;
  for(let axis=0;axis<2;axis++){
    const on=green(axis*Math.PI/2,time);
    const go=mats[4+axis*2],stop=mats[5+axis*2];
    go.color.setHex(on?0x18c993:0x19352d);
    stop.color.setHex(on?0x482325:0xdf321c);
    go.emissive.setHex(0x15e976);
    stop.emissive.setHex(0xff1508);
    go.emissiveIntensity=on?3.8:0;
    stop.emissiveIntensity=on?0:3.9;
  }
  mats[8].emissiveIntensity=night?6:weather===8?2.1:.04;
}
