// Inner wall planes in survey units. Use only continuous opaque apartment
// backs. Leave the central passage and stair wells open. If even one corner
// of the padded traffic box projects outside the same wall, keep it.
const walls=[
  [true,2250,412,610],[true,2250,802,1000],
  [false,250,550,1380],[false,250,1560,2040],
  [false,1180,1580,2040]
]
function behind(u,v,x,z,r,plane,left,right){
  if((u-plane)*(x-plane)>=0||Math.abs(x-plane)<=r)return false
  for(let sign=-1;sign<=1;sign+=2){
    const t=(plane-u)/(x+sign*r-u)
    const centre=v+t*(z-v)
    if(centre-t*r<=left||centre+t*r>=right)return false
  }
  return true
}
const hidden=[]
export function restoreTraffic(){
  for(const g of hidden)g.visible=true
  hidden.length=0
}
export function occludeTraffic(site,eye,cars,pedestrians){
  if(eye.y>site.height+7||eye.y<site.height)return
  const p=site.local(eye.x,eye.z)
  hide(cars)
  if(pedestrians)hide(pedestrians)
  function hide(actors){
    for(const car of actors){
      if(!car.g.visible)continue
      const pos=car.g.position
      if(pos.y>site.height+3||pos.y<site.height-.5)continue
      const q=site.local(pos.x,pos.z),r=car.n===0?190:car.n===1?150:55
      for(const [east,plane,left,right] of walls){
        if(east?behind(p.x,p.z,q.x,q.z,r,plane,left,right):
          behind(p.z,p.x,q.z,q.x,r,plane,left,right)){
          hidden.push(car.g)
          car.g.visible=false
          break
        }
      }
    }
  }
}
