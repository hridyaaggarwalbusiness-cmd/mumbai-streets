import {Box3,Ray,Vector3} from 'three'

// Use the same tread centres, nosings and finished levels as Blender's
// society/b.py and court.py. The capsule follows the continuous ramp. Feet
// cast vertically against the discrete surfaces without shaking the camera.
export function stairs(site){
  const boxes=[]
  function slab(x,z,top,width,depth){
    boxes.push(new Box3(new Vector3(x-width/2,top-1,z-depth/2),
      new Vector3(x+width/2,top,z+depth/2)))
  }
  for(let j=0;j<16;j++)slab(1524.88,371-7*(j+.5),3+(j+1)*103/16,40.96,7.22)
  for(let j=0;j<5;j++)slab(1477.46,992.85+10.5*j,7+6*j,54.78,11.3)
  for(let j=0;j<12;j++)slab(1445.37-10.56*j,1064.25,37.25+6.25*j,11.06,48.25)
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),hit=new Vector3()
  function center(ankle){
    const q=site.local(ankle.x,ankle.z)
    let x=q.x,z=q.z
    if(x>1504&&x<1545&&z>=259&&z<=371)z=367.5-7*Math.min(15,Math.floor((371-z)/7))
    else if(x>1450&&x<1505&&z>=988&&z<1040.5)z=993.25+10.5*Math.floor((z-988)/10.5)
    else if(z>1040&&z<1088&&x>1323.68&&x<=1450.4)x=1445.12-10.56*Math.floor((1450.4-x)/10.56)
    else return
    const p=site.world(x,z)
    ankle.x=p.x;ankle.z=p.z
  }
  function ground(x,z,y){
    if(!site.overlaps(x,z))return y
    const local=site.local(x,z)
    if(local.x<1315||local.x>1550||local.z>393&&local.z<978)return y
    ray.origin.set(local.x,1+(y-site.height)/.03+11,local.z)
    let highest=-Infinity
    for(const box of boxes){
      if(ray.intersectBox(box,hit)&&hit.y>highest)highest=hit.y
    }
    return ray.origin.y-highest<21?site.height+(highest-1)*.03:y
  }
  ground.center=center
  return ground
}
