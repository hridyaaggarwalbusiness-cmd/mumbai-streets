import * as T from 'three'

const {clamp,damp}=T.MathUtils
const tau=2*Math.PI

// Build mono foley from damped body modes, band-limited friction and short
// irregular clusters of impacts. Keep the samples, vary the replay rate.
function foley(ctx){
  const bank=new Map(),rate=24000
  let seed=0x8f49c1
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function render(name,seconds,build){
    const b=ctx.createBuffer(1,Math.ceil(rate*seconds),rate),samples=b.getChannelData(0)
    function mode(start,freq,decay,level,sweep=0){
      const from=Math.round(start*rate),end=Math.min(samples.length,from+Math.ceil(7*rate*decay))
      for(let i=from;i<end;i++){
        const t=(i-from)/rate
        samples[i]+=level*Math.exp(-t/decay)*Math.sin(tau*(freq*t+sweep*(1-Math.exp(-t*65))))
      }
    }
    function rub(start,attack,decay,level,low,high){
      let hi=0,lo=0
      const a=1-Math.exp(-tau*high/rate),b=1-Math.exp(-tau*low/rate)
      const from=Math.round(start*rate),end=Math.min(samples.length,from+Math.ceil(6*rate*decay))
      for(let i=from;i<end;i++){
        const t=(i-from)/rate
        hi+=a*(random()*2-1-hi);lo+=b*(hi-lo)
        samples[i]+=(hi-lo)*level*Math.min(1,t/attack)*Math.exp(-Math.max(0,t-attack)/decay)
      }
    }
    build(mode,rub)
    for(let i=samples.length-96;i<samples.length;i++)samples[i]*=(samples.length-i)/96
    bank.set(name,b)
  }
  for(const [name,body,edge,grit] of [
    ['concrete',108,.5,6],['tile',143,.68,1],['grass',69,.16,17],['gravel',87,.28,27]
  ])render(name,.32,(mode,rub)=>{
    mode(0,body,.028,.44,.96)
    mode(.041,body*.78,.035,.26,.64)
    rub(0,.001,.019,edge,190,3300)
    rub(.035,.012,.034,.46,180,1240)
    if(name==='tile'){
      mode(.003,993,.019,.084)
      mode(.042,1560,.013,.05)
    }
    for(let i=0;i<grit;i++){
      const t=random()*.145
      if(name==='grass')rub(t,.008,.022,.062,540,4200)
      else rub(t,.001,.007,.08+random()*.22,960,2200+random()*5100)
    }
  })
  render('wet',.32,(mode,rub)=>{
    rub(0,.006,.048,.49,450,6300)
    for(let i=0;i<22;i++)
      mode(.018+random()*.142,670+random()*2390,.006,.07,-2.5)
  })
  render('cloth',.34,(_,rub)=>{rub(0,.042,.05,.24,800,3100);rub(.067,.035,.05,.14,540,2400)})
  render('breath',.94,(_,rub)=>{rub(0,.23,.14,.43,320,1420);rub(.1,.08,.14,.13,1400,3200)})
  render('land',.42,(mode,rub)=>{mode(0,59,.052,.55,1.36);rub(.018,.005,.046,.61,60,620)})
  render('rail',.25,(mode,rub)=>{
    rub(0,.001,.021,.6,300,2300)
    for(const f of [217,519,952])mode(.003,f,.032,.13)
  })
  render('sit',.38,(mode,rub)=>{mode(0,114,.042,.42,.62);rub(.009,.038,.065,.52,120,1050)})
  render('horn',.37,mode=>{
    for(const f of [366,445,732,890])mode(0,f,.118,.26)
  })
  render('knock',.4,(mode,rub)=>{
    for(const t of [0,.162]){
      rub(t,.002,.016,.43,250,2300)
      for(const f of [177,381,734])mode(t,f,.026,.23,.12)
    }
  })
  render('bell',2.9,(mode,rub)=>{
    rub(0,.001,.012,.28,590,5000)
    for(const [f,d,v] of [[536,.53,.25],[538,.46,.18],[1098,.34,.18],[1437,.27,.12],[2390,.13,.094],[3505,.058,.09]])
      mode(0,f,d,v)
  })
  return bank
}

function sound(camera){
  let ctx,bank,master,quiet=false
  const pool=[],axis=new T.Vector3()
  function unlock(){
    if(quiet||ctx?.state==='running')return
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext
        if(!Audio)return
        ctx=new Audio()
        master=ctx.createGain()
        master.gain.value=.52
        master.connect(ctx.destination)
        bank=foley(ctx)
        for(let i=0;i<12;i++){
          const gain=ctx.createGain(),pan=ctx.createStereoPanner()
          gain.connect(pan).connect(master)
          pool.push({gain,pan,until:0})
        }
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{})
    }catch{/* A device without audio still runs the game. */}
  }
  window.addEventListener('keydown',unlock,true)
  window.addEventListener('pointerdown',unlock,true)
  function play(name,p,level=1,rate=1){
    if(quiet||!bank||ctx.state!=='running'||document.hidden)return
    const now=ctx.currentTime,slot=pool.find(s=>s.until<=now)
    if(!slot)return
    const source=ctx.createBufferSource()
    source.buffer=bank.get(name)
    source.playbackRate.value=rate*(.958+Math.random()*.084)
    const {x,y,z}=camera.position,dx=p.x-x,dy=p.y-y,dz=p.z-z
    axis.set(1,0,0).applyQuaternion(camera.quaternion)
    const d=Math.max(1,Math.hypot(dx,dy,dz))
    slot.pan.pan.value=clamp((dx*axis.x+dy*axis.y+dz*axis.z)/d,-1,1)
    slot.gain.gain.value=level/(1+.15*(d-1))
    slot.until=now+source.buffer.duration/source.playbackRate.value
    source.connect(slot.gain)
    source.start()
  }
  function mute(value){
    if(quiet===value)return
    quiet=value
    if(master)master.gain.setTargetAtTime(quiet?0:.52,ctx.currentTime,.009)
  }
  return {play,mute}
}
function surface(site,plan,p){
  if(site.overlaps(p.x,p.z)){
    const {x,z}=site.local(p.x,p.z)
    if(x<243&&z<940&&Math.abs(z-450)>24&&p.y<=site.height+.015)return 'grass'
    if(p.y>site.height+.015||(x>466&&z<1120))return 'tile'
    return 'concrete'
  }
  if(Math.abs(p.y-1.91)<.005)return 'grass'
  if(plan.project(p.x,p.z,p.y,undefined,3.85)||Math.abs(p.y-2.005)<.01)return 'concrete'
  return 'gravel'
}

export function effects({scene,site,camera,plan}){
  const {play,mute}=sound(camera),ground=groundEffects(scene)
  let effort=0,breath=0,board,stage=0
  function cue(name,w){
    if(name==='enter'||name==='exit'){
      board=w.board;stage=0
      play('cloth',w,.74)
    }else if(['bell','sit','knock','horn'].includes(name))play(name,w,.65)
  }
  function update(dt,w,contacts,mode,quiet,feet){
    ground(dt,w,contacts,mode,feet)
    mute(!!quiet)
    if(!w){effort=breath=0;board=null;return}
    if(board&&board===w.board){
      const u=(board.age-board.lead)/1.86
      if(stage===0&&u>(board.enter?.34:.13)){
        play('rail',w,.44);play('cloth',w,.7);stage=1
      }
      if(stage===1&&u>(board.enter?.81:.76)){
        play(board.enter?'sit':'concrete',w,.67);stage=2
      }
    }
    effort=damp(effort,clamp((w.speed-1.6)/3,0,1),w.speed>2?.88:.32,dt)
    breath-=dt
    if(effort>.18&&breath<=0){
      play('breath',w,.52*effort,.9+.25*effort)
      breath=2.15-1.12*effort
    }
    let landed=false
    for(const p of contacts){
      const kind=surface(site,plan,p),level=(.3+.62*p.strength)*(1-.57*w.crouch)
      play(kind,p,level,p.side==='L'?1.04:.96)
      play('cloth',w,level*.48,1+.2*p.strength)
      if(mode===9&&kind!=='grass')play('wet',p,level*.86)
      if(p.landing&&!landed){play('land',p,level);landed=true}
    }
  }
  return {cue,update}
}

// Reuse a small pool of rings and ballistic drops. Contact darkening follows
// each sole independently, including where a tread splits the support plane.
function groundEffects(scene){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d'),r=c.createRadialGradient(32,32,1,32,32,32)
  r.addColorStop(0,'#100907');r.addColorStop(.56,'#10090778');r.addColorStop(1,'#10090700')
  c.fillStyle=r;c.fillRect(0,0,64,64)
  const map=new T.CanvasTexture(canvas),quad=new T.PlaneGeometry(.44,.62)
  const sole=['L','R'].map(()=>{
    const shadow=new T.Mesh(quad,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    shadow.rotation.order='YXZ';shadow.rotation.x=-Math.PI/2
    shadow.visible=false;scene.add(shadow)
    return shadow
  })
  const ring=new T.RingGeometry(.89,1,22)
  const rings=Array.from({length:4},()=>{
    const m=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xb4d6ee,transparent:true,depthWrite:false}))
    m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m)
    return {m,age:1}
  })
  const dots=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(4*9*3),3)
  dots.setAttribute('position',position)
  const spray=new T.Points(dots,new T.PointsMaterial({size:.017,color:0xd7ebff,transparent:true,opacity:.72,depthWrite:false}))
  spray.frustumCulled=spray.visible=false;scene.add(spray)
  let next=0
  return (dt,w,contacts,mode,feet)=>{
    for(let i=0;i<2;i++){
      const p=feet?.[i],m=sole[i]
      m.visible=!!(w&&p&&p.weight>.01&&!w.board)
      if(!m.visible)continue
      m.position.set(p.x,p.y+.016,p.z);m.rotation.y=-w.angle
      m.material.opacity=(mode===7?.77:.82)*p.weight
    }
    if(w&&mode===9&&!w.board)for(const p of contacts){
      const s=rings[next++%4]
      s.age=0;s.m.position.set(p.x,p.y+.016,p.z);s.force=p.strength
    }
    spray.visible=false
    for(let i=0;i<4;i++){
      const s=rings[i],t=s.age+=dt,m=s.m
      m.visible=t<.34&&mode===9
      if(m.visible){
        m.scale.setScalar(.038+.62*t);m.material.opacity=.48*(1-t/.34)
        spray.visible=true
      }
      if(t>1)continue
      for(let j=0;j<9;j++){
        const a=j*2.4+i*1.8,b=t*(.36+.042*j),y=t*(.65+s.force*.47+.07*(j%4)-4.9*t)
        position.setXYZ(i*9+j,m.position.x+b*Math.sin(a),m.visible&&y>0?m.position.y+y:-100,m.position.z+b*Math.cos(a))
      }
    }
    if(spray.visible)position.needsUpdate=true
  }
}
