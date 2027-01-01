// Inventory stays separate from the existing versioned driver ledger.
export function pocket({money,gps,site,toast,parked}) {
  let page='', bottle=0, quiet=false
  const key='gulmohar.pocket.1'
  try { bottle=Math.min(9,Math.max(0,Number(localStorage.getItem(key))||0)) } catch {}
  const style=document.createElement('style')
  style.textContent=`
  #pocket{position:fixed;z-index:12;right:3vw;top:50%;transform:translateY(-50%);width:min(312px,94vw);background:#123431;color:#fff7e6;box-sizing:border-box;padding:21px;border:5px solid #192326;border-radius:31px;max-height:94dvh;overflow:auto;box-shadow:0 12px 60px #0007;font:15px/1.38 system-ui;text-align:left}
  #pocket header{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600;color:#a9dacf;letter-spacing:.06em}
  #pocket header button{width:36px;text-align:center;padding:7px;margin:0;background:#30534e;color:white;border-radius:50%}
  #pocket h2{font:normal 31px Georgia;margin:17px 0 14px}
  #pocket button{display:block;cursor:pointer;font:600 14px system-ui;color:#173731;border:0;border-radius:10px;background:#ffce79;width:100%;padding:12px;margin:8px 0;text-align:left}
  #pocket button:hover,#pocket button:focus{background:white;color:#14302c}
  #pocket section{padding:13px;background:#fff0d6;color:#193831;border-radius:12px;margin-bottom:14px}
  #pocket p{display:flex;justify-content:space-between;gap:12px;margin:6px 0;font-size:14px}
  #walkHint{position:fixed;z-index:3;bottom:16%;left:50%;transform:translateX(-50%);color:#fff9ee;background:#0b1b1dec;border:1px solid #ffedc044;border-radius:10px;padding:10px 14px;font:600 14px system-ui;cursor:pointer}
  #walkHint b{color:#ffcb6c;margin-right:10px}
  #pad{display:none}
  @media(pointer:coarse){canvas{touch-action:none}#pad{display:flex;position:fixed;bottom:18vh;inset-inline:3vw;z-index:4;align-items:end;justify-content:space-between;touch-action:none;pointer-events:none}
  #pad aside{display:grid;grid-template-columns:repeat(3,42px);gap:6px}#pad div,#pad button{touch-action:none;pointer-events:auto;border-radius:50%;background:#122426c9;border:1px solid #ffe3ad88;color:#ffda92;font:600 11px system-ui;user-select:none}
  #pad button{width:42px;height:42px;padding:0}#pad button:active{background:#157e6c}
  #pad div{width:96px;height:96px;display:grid;place-items:center}#pad i{background:#ffce7b;width:40px;height:40px;border-radius:50%}
  #walkHint{bottom:6%;z-index:5}#mini{bottom:49vh!important;width:80px!important;height:80px!important}
  #pad [hidden]{display:none!important}#pad[data-hide]{display:none}}
  `
  document.head.append(style)
  function node(tag,id){const o=document.createElement(tag);o.id=id;document.body.append(o);return o}
  const panel=node('div','pocket'),prompt=node('button','walkHint'),pad=node('div','pad')
  panel.hidden=prompt.hidden=true
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Driver phone')
  pad.innerHTML='<div><i></i></div><aside></aside>'
  const send=(k,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k}))
  function tap(k){send(k,true);send(k,false)}
  let hintKey='e'
  prompt.onclick=()=>tap(hintKey)
  const stick=pad.querySelector('div'),nub=stick.firstChild
  const held=new Set(), stickAxis={x:0,z:0}
  let walking=false
  function release(){steer(0,0)}
  window.addEventListener('blur',release)
  function steer(x,z){
    const r=Math.hypot(x,z)
    const gain=walking&&r>.12?Math.min(1,(r-.12)/.88)/r:0
    stickAxis.x=x*gain;stickAxis.z=z*gain
    if(!walking)for(const [k,pressed] of [['a',x<-.22],['d',x>.22],['s',z>.22],['w',z<-.22]]){
      if(pressed===held.has(k))continue
      if(pressed)held.add(k);else held.delete(k)
      send(k,pressed)
    }
    nub.style.transform='translate('+x*30+'px,'+z*30+'px)'
  }
  function move(e){
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
    const div=Math.max(36,Math.hypot(x,z));steer(x/div,z/div)
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)}
  stick.onlostpointercapture=stick.onpointercancel=release
  const buttons=[]
  for(const [k,name] of [['f','Exit'],['g','Map'],['e','Use'],['v','View'],['c','Zoom'],['p','Phone'],['control','Duck'],['shift','Run'],[' ','Jump']]){
    const b=document.createElement('button');buttons.push(b);b.textContent=name;pad.lastChild.append(b)
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);send(k,true)}
    b.onlostpointercapture=()=>send(k,false)
  }
  const rupee=n=>'₹'+Math.round(n).toLocaleString('en-IN')
  function setBottle(n){bottle=n;try{localStorage.setItem(key,String(n))}catch{}}
  function buy(){
    if(bottle>=9)return toast('Your bag is full')
    if(!money.spend(15))return toast('You need ₹15')
    setBottle(bottle+1);toast('Lime soda in bag · ₹15')
  }
  function show(id){
    release()
    page=id
    panel.hidden=!page
    if(!page)return
    const d=money.data
    panel.innerHTML='<header>GULMOHAR  /  DAY '+d.day+'<button aria-label="Close">×</button></header><h2>'+({phone:'My phone',items:'In my bag',wallet:'Wallet',places:'Directions'})[page]+'</h2>'
    panel.querySelector('button').onclick=()=>show('')
    function rows(lines){
      const box=document.createElement('section')
      for(const [a,b] of lines){
        const row=document.createElement('p'),val=document.createElement('strong')
        val.textContent=b;row.append(a,val);box.append(row)
      }
      panel.append(box)
    }
    function action(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b)}
    if(id==='phone'){
      rows([['Savings',rupee(d.savings)],['Today’s trips',d.rides],['CNG remaining',d.fuel.toFixed(2)+' kg']])
      action('Wallet & shift earnings',()=>show('wallet'))
      action('Inventory',()=>show('items'))
      action('Find my auto',()=>{gps.select(parked());show('');toast('Follow the map back to your auto')})
      action('Society directions',()=>show('places'))
      action(quiet?'Turn sound on':'Mute footsteps & effects',()=>{quiet=!quiet;show(id)})
    }else if(id==='places'){
      for(const dest of site.poi)action(dest.name,()=>{gps.select(dest);show('')})
    }else if(id==='wallet'){
      rows([['Savings',rupee(d.savings)],['Cash',rupee(d.cash)],['UPI',rupee(d.upi)],['Tips included',rupee(d.tips)],['Bonuses',rupee(d.bonuses)],['Expenses',rupee(d.expenses)],['Shift profit',rupee(d.profit)]])
    }else{
      rows([['Auto keys','1'],['Lime soda',bottle+' / 9'],['Wallet',rupee(d.savings)]])
      if(bottle)action('Drink lime soda',()=>{setBottle(bottle-1);show('');toast('Lime soda · '+bottle+' left')})
      else action('Directions to Abdul’s store',()=>{gps.select(site.poi[1]);show('')})
    }
    if(id!=='phone')action('‹  Home',()=>show('phone'))
  }
  const help=document.querySelector('#hud .keys'),driveHelp=help.innerHTML
  let last
  function update(w,label,k,hide){
    if(walking!==!!w||hide&&(stickAxis.x||stickAxis.z||held.size)){
      release()
      walking=!!w
    }
    const visible=!!label&&!page&&!hide
    const tag=[!!w,label,k,hide,page].join('|')
    if(last===tag)return
    last=tag;hintKey=k
    help.innerHTML=w?'<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>Space</kbd> Jump <kbd>Ctrl</kbd> Crouch <kbd>V C Q</kbd> View <kbd>P</kbd> Phone <kbd>I</kbd> Bag':driveHelp
    prompt.hidden=!visible
    if(visible){const button=document.createElement('b');button.textContent=k.toUpperCase();prompt.replaceChildren(button,label)}
    pad.toggleAttribute('data-hide',!!page||hide)
    buttons.forEach((b,i)=>b.hidden=i>=3&&!w)
    buttons[0].textContent=w?'Enter':'Exit'
  }
  return {show,buy,update,stickAxis,release,get page(){return page},get quiet(){return quiet}}
}
