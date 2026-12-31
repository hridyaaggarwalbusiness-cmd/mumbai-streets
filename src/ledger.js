// Only committed accounts are persisted. Pending trips and animations are transient.
function makeLedger(S) {
  const key = "mumbai-streets.driver.v1", capacity = 3;
  const daily = () => ({
    active:true, cash:0, upi:0, tips:0, rides:0, distance:0, consumed:0,
    expenses:0, bonuses:0, clean:0, dailyStars:0, highRating:false
  });
  const d = {day:1, savings:500, fuel:capacity, completed:0, cancelled:0,
    reputation:50, stars:0, best:0, ...daily()};
  const fields = Object.keys(d);
  const goals = [
    ["Complete 5 rides",5,50], ["Earn ₹300",300,40],
    ["3 collision-free rides",3,30], ["Above 4.5★ after 4 rides",4,40]
  ].map(([label,target,reward])=>({label,target,reward}));
  Object.assign(d,{capacity,goals});
  let persistent = false, context, elapsed=0, changed=false;
  const receipts = new Map(), prepared = new WeakSet();
  const id = r => r.id ?? r;
  function calculate() {
    d.rating = d.completed ? d.stars/d.completed : 0;
    d.dailyRating = d.rides ? d.dailyStars/d.rides : 0;
    const progress = [d.rides,d.cash+d.upi,d.clean,d.rides];
    d.bonuses = 0;
    goals.forEach((g,i)=>{
      g.done = i===3 ? d.highRating : progress[i]>=g.target;
      g.progress = Math.min(progress[i],g.target);
      if(g.done)d.bonuses += g.reward;
    });
    d.earnings = d.cash+d.upi+d.bonuses;
    d.profit = d.earnings-d.expenses;
  }
  function prepare(r) {
    if(prepared.has(r))return;
    prepared.add(r);
    r.tip = Math.max(0,Math.round(r.tip || 0));
    const due = r.total + r.tip;
    r.tender = r.payment==="cash" ? Math.ceil(due/10)*10 : due;
    r.change = r.tender-due;
    r.keepChange = !!(r.change && r.rating>=4 &&
      (r.personality==="generous" || (r.tip && r.change<=5)));
    if(r.keepChange){ r.tip+=r.change; r.change=0; }
  }
  function pay(r) {
    if(receipts.has(id(r)))return receipts.get(id(r));
    if(!d.active || r.cancelled)return null;
    prepare(r);
    const total = r.total+r.tip, before = d.bonuses;
    if(r.payment==="upi")d.upi+=total;
    else d.cash+=total;
    d.tips+=r.tip;
    d.completed++; d.rides++;
    if(!r.collision)d.clean++;
    d.stars+=r.rating;
    d.dailyStars+=r.rating;
    if(d.rides>=4 && d.dailyStars>4.5*d.rides)d.highRating=true;
    d.reputation=Math.max(0,Math.min(100,d.reputation+(r.rating-3)*2-(r.collision?2:0)));
    calculate();
    const bonus = d.bonuses-before;
    d.savings+=total+bonus;
    const summary = {name:r.name, distance:r.tripDistance, fare:r.total,
      waitFee:r.waitFee||0, extras:r.extras||0, tip:r.tip, total, rating:r.rating,
      payment:r.payment, tender:r.tender, change:r.change, keepChange:r.keepChange, bonus};
    receipts.set(id(r),summary);
    save();
    if(r.payment==="upi")confirmSound();
    if(bonus)S.toast("Daily challenge reward +₹"+bonus);
    return summary;
  }
  function cancel(r) {
    if(!d.active || receipts.has(id(r)))return;
    receipts.set(id(r),null);
    d.cancelled++;
    d.reputation=Math.max(0,d.reputation-5);
    save();
  }
  function station(){
    let best = {distance:Infinity};
    for(const stop of S.route.stops){
      if(stop.category!=="fuel")continue;
      // Rank by drivable distance so a river, railway or elevated crossing
      // cannot make the wrong pump appear closer than the accessible one.
      const distance = plan.route(contact,stop).length;
      if(distance<best.distance)best={name:stop.name,z:stop.z,distance,stop};
    }
    return best;
  }
  function price(){
    return d.fuel>=capacity ? 0 : Math.ceil((capacity-d.fuel)*100)+(station().distance>5?25:0);
  }
  function tick(dt){
    if(!d.active || !(dt>0))return;
    const r = S.phase==="ON_TRIP" ? S.ride : null;
    const load = r ? .09*(r.count||1) + (r.luggage==="case" ? .08 : r.luggage==="bag" ? .03 : 0) : 0;
    // Street-scale simulation. Idling uses a trickle even when stationary.
    const metres = Math.max(0,S.distance||0);
    const accel = Math.min(6,Math.max(0,(S.accel||0)*(S.v<0?-1:1)));
    const fuel = Math.min(d.fuel,.000085*dt+metres*.000044*(1+load+.1*accel));
    d.distance+=metres;
    d.fuel-=fuel;
    d.consumed+=fuel;
    if(fuel && !d.fuel)S.toast("Tank empty · Open the dashboard to refuel.",6);
    changed ||= !!(fuel || metres);
    elapsed+=dt;
    if(changed && elapsed>=15 && S.phase==="AVAILABLE")save();
  }
  function unlock(){
    try{
      const Audio = window.AudioContext || window.webkitAudioContext;
      if(!Audio)return;
      context ||= new Audio();
      if(context.state==="suspended")context.resume().catch(()=>{});
    }catch{}
  }
  function confirmSound(){
    if(!context)return;
    try{
      const t=context.currentTime, tone=context.createOscillator(), gain=context.createGain();
      tone.frequency.setValueAtTime(730,t);
      tone.frequency.exponentialRampToValueAtTime(1380,t+.07);
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.exponentialRampToValueAtTime(.1,t+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.32);
      tone.connect(gain); gain.connect(context.destination);
      tone.start(t); tone.stop(t+.33);
    }catch{}
  }
  function serialize(){
    return JSON.stringify({format:key, account:Object.fromEntries(fields.map(k=>[k,d[k]]))});
  }
  function restore(raw){
    if(typeof raw!=="string" || raw.length>16384)return false;
    const file=JSON.parse(raw), a=file?.account;
    if(file?.format!==key || !a || typeof a!=="object" || Array.isArray(a))return false;
    const next={};
    for(const k of fields){
      const n=a[k];
      if(typeof d[k]==="boolean"){
        if(typeof n!=="boolean")return false;
      }else{
        if(!Number.isFinite(n) || Math.abs(n)>1e12 || (!["savings","best"].includes(k) && n<0))return false;
        if(!["fuel","distance","consumed","stars","dailyStars","reputation"].includes(k) &&
           !Number.isSafeInteger(n))return false;
      }
      next[k]=n;
    }
    const prior=a.completed-a.rides, priorStars=a.stars-a.dailyStars;
    if(!a.day || a.fuel>capacity || a.reputation>100 || a.clean>a.rides ||
       a.tips>a.cash+a.upi || a.dailyStars<a.rides || a.dailyStars>5*a.rides ||
       prior<0 || priorStars<prior || priorStars>5*prior ||
       (a.highRating && a.rides<4) || (!a.highRating && a.rides>=4 && a.dailyStars>4.5*a.rides))return false;
    Object.assign(d,next);
    calculate();
    S.day=d.day;
    receipts.clear();
    return true;
  }
  function save(){
    elapsed=0; changed=false;
    try{
      const raw=serialize();
      localStorage.setItem(key,raw);
      persistent=localStorage.getItem(key)===raw;
    }catch{persistent=false;}
  }
  function download(){
    try{
      const link=document.createElement("a");
      link.href=URL.createObjectURL(new Blob([serialize()],{type:"application/json"}));
      link.download="Mumbai-Streets-day-"+d.day+".json";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{S.toast("Could not export your shift.");}
  }
  function upload(){
    const input=document.createElement("input");
    input.type="file"; input.accept=".json,application/json";
    input.onchange=async()=>{
      const f=input.files[0];
      if(!f)return;
      try{
        if(f.size>16384)throw Error();
        const raw=await f.text();
        if(S.phase!=="AVAILABLE")return S.toast("Finish the ride before importing.");
        if(!restore(raw))throw Error();
      }catch{return S.toast("Invalid save file. Current shift unchanged.");}
      S.summary=null;
      S.people?.reset();
      S.candidate=null;
      S.canStop=S.ready=false;
      save();
      S.toast("Day "+d.day+" restored.");
    };
    input.click();
  }
  function action(k){
    if(k==="export")return download();
    if(S.phase!=="AVAILABLE" && !(k==="fuel" && S.phase==="ON_TRIP"))return;
    if(k==="import")return upload();
    if(k==="fuel"){
      if(!d.active)return S.toast("Start a shift before refuelling.");
      if(Math.abs(S.v)>.45)return S.toast("Stop the auto to refuel.");
      const cost=price();
      if(!cost)return S.toast("Tank is already full.");
      d.expenses+=cost;
      d.savings-=cost;
      d.fuel=capacity;
      calculate();
      S.toast("Tank full · ₹"+cost+(d.savings<0?" · On credit":""));
    }else if(k==="end" && d.active){
      d.active=false;
      d.best=d.day===1 ? d.profit : Math.max(d.best,d.profit);
      S.toast("Shift closed · Net ₹"+d.profit);
    }else if(k==="start" && !d.active){
      S.day=++d.day;
      Object.assign(d,daily());
      calculate();
      S.summary=null;
    }else return;
    save();
  }
  calculate();
  try{
    const raw=localStorage.getItem(key);
    if(raw)restore(raw);
    localStorage.setItem(key+".probe","1");
    persistent=localStorage.getItem(key+".probe")==="1";
    localStorage.removeItem(key+".probe");
  }catch{persistent=false;}
  if(typeof window!=="undefined")window.addEventListener("pagehide",()=>{if(changed)save();});
  function spend(n){
    if(!Number.isSafeInteger(n)||n<=0||n>d.savings)return false;
    d.expenses+=n;d.savings-=n;calculate();save();return true;
  }
  return {data:d,tick,spend,pay,prepare,cancel,action,unlock,station,price,get persistent(){return persistent;}};
}
