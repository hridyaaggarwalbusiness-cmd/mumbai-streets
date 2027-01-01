function makeShiftUI(S){
  const style=document.createElement("style");
  style.textContent=`
  #shiftUI,#shiftUI *{box-sizing:border-box;min-width:0}
  #shiftUI{position:fixed;inset:0;pointer-events:none;z-index:2;--ink:#0e1b1ded;--gold:#ffc56d;--mint:#96ecc4;--soft:#c5d3cf;--edge:#fff1ce33;--accent:var(--gold);color:#fff9e9;font:500 clamp(12px,1vw,15px)/1.4 Arial,sans-serif;font-variant-numeric:tabular-nums}
  #shiftUI[data-sky="8"]{--accent:#cce3eb;--ink:#192429f2}
  #shiftUI[data-sky="9"]{--accent:#9adffd;--ink:#0c1927ef}
  #shiftUI .tile,#shiftUI button{border:1px solid var(--edge);border-radius:9px;color:inherit;background:var(--ink)}
  #shiftUI .tile{padding:.82em 1em;box-shadow:0 3px 12px #07131226}
  #shiftUI button{pointer-events:auto;cursor:pointer;font:600 1em Arial,sans-serif;min-height:2.5em;padding:.55em .72em;white-space:nowrap}
  #shiftUI button:disabled{opacity:.54;cursor:default}
  #shiftUI button:hover:enabled,#shiftUI button:focus-visible{border-color:var(--accent);filter:brightness(1.22)}
  #shiftUI button.good{background:var(--gold);color:#17221f}
  #shiftUI button.good kbd{color:inherit}
  #shiftUI kbd{font-size:.95em;margin-right:.38em}
  #shiftUI .row{display:flex;align-items:center;gap:.52em;justify-content:space-between}
  #shiftUI .line{border-top:1px solid var(--edge);margin-top:.62em;padding-top:.62em}
  #shiftUI .dim{color:var(--soft)}
  #shiftUI .tag{color:var(--accent);font-size:.85em;font-weight:700;letter-spacing:.115em;text-transform:uppercase}
  #shiftUI .big{font-size:1.28em;line-height:1.35;font-weight:700}
  #shiftUI .mint{color:var(--mint)}
  #shiftUI .stack{position:absolute;display:grid;gap:.55em;top:calc(3vh + 61px)}
  #shiftUI .left{left:2vw;justify-items:start}
  #shiftUI .right{right:2vw;justify-items:end;max-width:48vw}
  #shiftUI .right{grid-template-columns:minmax(0,1fr)}
  #shiftUI[data-view="3"][data-service="yes"] .right{bottom:2vh;top:auto;max-width:49vw;gap:.25em}
  #shiftUI[data-view="3"][data-service="yes"] .card{width:auto;padding:.47em .82em}
  #shiftUI[data-view="3"][data-service="yes"] .talk{position:fixed;right:2vw;top:calc(3vh + 50px);max-width:42vw}
  #shiftUI[data-view="3"][data-service="yes"] .receipt{position:fixed;left:2vw;bottom:19vh;width:19em}
  body:has(#shiftUI[data-view="3"][data-service="yes"]) #hud .keys{display:none}
  #shiftUI.boarding .right{top:auto;bottom:4vh}
  #shiftUI.enroute .card{width:min(19em,44vw);padding:.48em .75em;background:#07181cd6}
  #shiftUI.enroute .card button{padding:.15em .38em;min-height:1.63em}
  #shiftUI.enroute .talk{font-size:.94em;padding:.43em .66em}
  #shiftUI.boarding .card{width:auto;padding:.4em .8em}
  #shiftUI .card{width:24em;max-width:100%;border-top:2px solid var(--accent)}
  #shiftUI[data-view="2"] .right{top:29%;width:min(30vw,19em);max-width:calc(100vw - 120px)}
  #shiftUI[data-view="2"] .right .card{font-size:.91em}
  #shiftUI[data-view="2"][data-dialog="yes"] .right{top:calc(3vh + 55px);width:min(45vw,24em);max-width:45vw}
  body:has(#shiftUI[data-view="2"]) #hud .keys{display:none}
  body:has(#shiftUI[data-view="2"]) #hud .drive{bottom:1vh;left:.7vw;padding:5px 9px;transform:scale(.76);transform-origin:left bottom}
  #shiftUI .talk{max-width:23em;font-style:italic}
  #shiftUI .panel:not(:empty){position:absolute;inset:0;display:flex;overflow:auto;pointer-events:auto;background:#071212a8;padding:2vh}
  #shiftUI .sheet{margin:auto;width:min(52em,96vw);padding:1.4em;background:var(--ink)}
  #shiftUI .cols{display:grid;grid-template-columns:1fr 1fr;gap:1.5em}
  #shiftUI .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:.6em}
  #shiftUI .sheet .line{margin-top:.9em;padding-top:.9em}
  #shiftUI .sheet .row{margin:.26em 0}
  #shiftUI .bar{height:4px;background:var(--edge);border-radius:4px;overflow:hidden;margin:.38em 0 .75em}
  #shiftUI .bar i{display:block;height:100%;background:var(--mint)}
  #shiftUI .fill>*{flex:1}
  #shiftUI .alert{color:#ffbd91}
  #shiftUI .tile:empty{display:none}
  @media(max-width:990px){#hud .keys{gap:6px;font-size:11px;padding:10px}#hud .keys kbd{font-size:11px}}
  @media(max-width:850px),(max-height:480px){
    #shiftUI{font-size:11px}
    #shiftUI .stack{top:calc(3vh + 49px);gap:.36em}
    #shiftUI .tile{padding:.58em .76em}
    #shiftUI button{min-height:2.3em;padding:.47em .56em}
    #shiftUI .sheet .line{margin-top:.55em;padding-top:.55em}
    #shiftUI .line{margin-top:.44em;padding-top:.44em}
    #hud>div{padding:7px 10px;gap:9px}
    #hud .drive b{font-size:23px}
  }
  @media(max-height:410px){
    #shiftUI .sheet{line-height:1.23}
    #shiftUI .sheet .row{margin:.12em 0}
    #shiftUI .sheet .bar{margin:.24em 0 .38em}
    #shiftUI .sheet .line{margin-top:.38em;padding-top:.38em}
    #shiftUI .panel:not(:empty){padding:1vh}
  }
  @media(max-width:550px){
    #shiftUI .right{max-width:calc(96vw - 112px)}
    #shiftUI .cols{grid-template-columns:1fr;gap:.65em}
    #shiftUI .row{flex-wrap:wrap}
    #shiftUI .stats{grid-template-columns:repeat(2,1fr)}
    #hud .right small,#hud .right strong{display:none}
  }`;
  document.head.appendChild(style);
  const root=document.createElement("div");
  root.id="shiftUI";
  root.innerHTML='<div class="stack left"></div><div class="stack right"></div><div class="panel"></div>';
  document.body.appendChild(root);
  const [left,right,panel]=root.children;
  const safe=t=>String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const cash=v=>"₹"+Math.round(v||0), metres=v=>Math.round(Math.abs(v))+" m";
  const tag=s=>'<span class="tag">'+s+'</span>', big=s=>'<div class="big">'+s+'</div>';
  const dim=s=>'<div class="dim">'+s+'</div>', mint=s=>'<b class="mint">'+s+'</b>';
  const row=(s,c="")=>'<div class="row '+c+'">'+s+'</div>';
  const tile=(s,c="")=>'<div class="tile '+c+'">'+s+'</div>';
  const button=(action,label,key="",good=false,disabled=false)=>'<button type="button" data-act="'+action+'" class="'+(good?"good":"")+'" '+(disabled?"disabled":"")+'>'+(key?'<kbd>'+key+'</kbd>':'')+label+'</button>';
  const bar=(n,d)=>'<div class="bar"><i style="width:'+Math.min(100,Math.max(0,100*n/(d||1)))+'%"></i></div>';
  const update=(node,html)=>{if(node._html!==html){node.innerHTML=node._html=html;}};
  root.addEventListener("click",event=>{
    const b=event.target.closest("button");
    if(b&&!b.disabled){b.blur();S.action(b.dataset.act);}
  });
  function dashboard(d){
    const free=S.phase==="AVAILABLE", station=S.money.station(), cost=S.money.price();
    const stat=(name,value)=>'<div>'+tag(name)+big(value)+'</div>';
    const pair=(name,value)=>row(dim(name)+'<b>'+value+'</b>');
    let head=row('<div>'+tag("Mumbai · Day "+d.day+" · Paused")+big(d.active?"Driver dashboard":"Shift closed")+'</div>'+button("tab","Close","Tab"));
    head+='<div class="stats line">'+stat("Earnings",cash(d.earnings))+stat("Profit",cash(d.profit))+stat("Savings",cash(d.savings))+stat("Rating","★ "+(+d.rating).toFixed(1))+'</div>';
    let shift=tag("Shift ledger")+pair("Rides · Distance",d.rides+" · "+metres(d.distance))+pair("Cash · UPI",cash(d.cash)+" · "+cash(d.upi))+pair("Tips · Bonuses",cash(d.tips)+" · "+cash(d.bonuses))+pair("Fuel used · Expenses",(+d.consumed).toFixed(2)+" L · "+cash(d.expenses));
    shift+='<div class="line">'+row(tag("Fuel")+'<b>'+ (+d.fuel).toFixed(2)+' / '+d.capacity+' L</b>')+bar(d.fuel,d.capacity)+dim(safe(station.name)+" · "+metres(station.distance)+(station.distance>5?" · ₹25 delivery":" · At pump"))+row(button("fuel",cost?"Fill tank · "+cash(cost):"Tank full","",false,!cost||!d.active||(!free&&S.phase!=="ON_TRIP"))+(free&&station.distance>5?button("pump","Route to CNG"):""),"fill")+'</div>';
    let goals=row(tag("Daily challenges")+mint("Today ★ "+d.dailyRating.toFixed(1)))+d.goals.map(g=>row('<b>'+safe(g.label)+'</b>'+mint(g.done?"✓ "+cash(g.reward):g.progress+"/"+g.target+" · +"+cash(g.reward)))+bar(g.progress,g.target)).join("");
    goals+='<div class="line">'+tag("Career")+pair("Completed · Cancelled",d.completed+" · "+d.cancelled)+pair("Reputation · Best",d.reputation+" · "+cash(d.best))+'</div>';
    let foot=row(button("i","Riders "+(S.indicator?"on":"off"),"I")+button("m","Meter "+(S.showMeter?"on":"off"),"M")+button("export","Export")+button("import","Import","",false,!free)+button(d.active?"end":"start",d.active?"End shift":"Start shift","",true,!free),"line");
    foot+=dim((S.money.persistent?"Autosaved locally":"Session only · Export to save")+(free?" · Green map dots mark CNG stations. Delivery costs ₹25 extra.":" · Finish this ride to change shifts or import."));
    return tile(head+'<div class="cols line"><div>'+shift+'</div><div>'+goals+'</div></div>'+foot+(S.notice?mint(safe(S.notice)):""),"sheet");
  }
  function rate(r){
    return (r.weather===9?"Rain +15% · Night +10%":r.weather===8?"Fog · Standard rate":"Sun · Standard rate")+
      (r.caseFee?" · Case +₹5":"");
  }
  function request(r){
    const talk=S.phase==="NEGOTIATING", meter=r.preference==="meter";
    const sec=Math.max(0,Math.ceil(r.deadline-S.clock));
    let text=row(tag(r.premium?"Premium request":talk?"Negotiating":"Ride request")+'<b>'+sec+' s</b>')+big(r.to.name)+dim(r.from.name+" · "+metres(r.length));
    text+='<div class="line"><b>'+r.name+" · "+r.kind+" ("+r.count+")</b>"+dim(r.personality+" · "+(r.luggage==="none"?"no luggage":r.luggage)+" · "+r.payment.toUpperCase())+'</div>';
    text+=row(mint(meter?"By meter":"Offer "+cash(r.offer))+dim("Est. "+cash(r.expected)+" · ₹5/100 m"),"line");
    text+=dim((meter?"Locks at pickup · ":"All inclusive · ")+rate(r));
    if(talk)text+=row(button("j","−","J")+big(cash(r.counter))+button("k","+","K")+button("b","Submit","B",true),"line");
    text+=row(button("e","Accept","E",!talk)+(talk?"":button("n","Negotiate","N"))+button("q","Decline","Q"),"line fill");
    return text;
  }
  function direction(gap,pickup){
    if(!pickup&&gap>20)return gps.instruction;
    if(gap< -2.3)return "↓ Reverse slowly";
    if(gap>2.3)return gap<15||Math.abs(S.v)>6?"↖ Slow down · Stop on left":"↑ Ahead · Stop on left";
    if(!atLeft())return "← Move left";
    if(S.doorBlocked)return "Wait for traffic";
    return Math.abs(S.v)>.32?"Brake · Stop here":"Hold here";
  }
  function service(d,r){
    const p=S.phase, c=S.candidate;
    if(p==="AVAILABLE"||p==="COMPLETED"){
      if(!d.active)return tag("Off duty")+row(big("Day "+d.day)+button("start","Start shift","",true));
      if(c&&S.indicator){
        const gap=bayGap(c.from);
        return row(tag("Pick-up · "+c.count+" waiting")+mint(metres(gap)))+big(c.from.name)+dim(direction(gap,true));
      }
      return "";
    }
    if(!r)return "";
    if((p==="REQUESTED"||p==="NEGOTIATING")&&!r.accepted)return request(r);
    if(p==="BOARDING"&&!r.cancelled)return row(tag("Boarding · "+r.count)+button("cancel","Cancel","X"));
    if(r.cancelled)return tag("Ride cancelled")+big("Passengers leaving");
    if(p==="PAYMENT"){
      return tag(r.payment==="upi"?"UPI · Processing":"Cash payment")+big(cash(r.total)+" + "+cash(r.tip)+" tip")+dim(r.payment==="upi"?"Waiting for confirmation…":(S.age<1.96?"Offering ":"Received ")+cash(r.tender)+(r.keepChange?" · Keep the change":" · Return "+cash(r.change)));
    }
    if(p==="EXITING"||p==="ARRIVED")return tag(p==="EXITING"?"Passengers leaving":"Arrived")+big(r.to.name);
    const trip=p==="ON_TRIP";
    if(trip){
      const event=r.feedback&&S.clock<r.feedback.until?r.feedback.message:null;
      const mood=event||Math.round(r.satisfaction)+"% · "+(r.fixed!=null?"Fixed":"Meter");
      return row("<b>"+safe(r.to.name)+"</b>"+mint(metres(Math.abs(S.remaining))))+
        dim(direction(S.remaining,false))+row(tag(mood)+button("cancel","Cancel","X"));
    }
    let text=row(tag(p==="BOARDING"?"Boarding":"Approaching")+mint(r.name+" × "+r.count))+big(r.to.name);
    if(p==="BOARDING")text+=row(dim(r.name+" · "+r.personality+" · "+Math.round(r.satisfaction)+"%")+button("cancel","Cancel","X"),"line");
    return text;
  }
  function receipt(s){
    return tile(row(tag(s.payment.toUpperCase()+" received")+mint("★ "+s.rating+" / 5"))+row(big(cash(s.total))+dim(s.name+" · "+metres(s.distance)))+dim("Fare "+cash(s.fare)+" · Tip "+cash(s.tip)+(s.bonus?" · Bonus "+cash(s.bonus):""))+
      dim("Included · Wait "+cash(s.waitFee)+" · Extras "+cash(s.extras))+
      (s.payment==="cash"?dim(s.keepChange?"Kept the change":"Tender "+cash(s.tender)+" · Change "+cash(s.change)):""),"receipt");
  }
  function render(){
    root.hidden=!S.hud&&!S.panel;
    if(root.hidden)return;
    if(root.dataset.sky!==String(S.weather))root.dataset.sky=S.weather;
    const serviceActive=S.ride&&!["REQUESTED","NEGOTIATING"].includes(S.phase)?"yes":"no";
    if(root.dataset.service!==serviceActive)root.dataset.service=serviceActive;
    root.classList.toggle("enroute",S.phase==="ON_TRIP");
    root.classList.toggle("boarding",S.phase==="BOARDING");
    if(root.dataset.view!==String(S.view))root.dataset.view=S.view;
    const dialog=["REQUESTED","NEGOTIATING"].includes(S.phase)?"yes":"no";
    if(root.dataset.dialog!==dialog)root.dataset.dialog=dialog;
    const d=S.money.data,r=S.ride;
    update(panel,S.panel?dashboard(d):"");
    if(S.panel){update(left,"");update(right,"");return;}
    if(walker){
      update(left,"");update(right,S.notice?tile(safe(S.notice),"talk"):"")
      return
    }
    let a=button("tab","Shift · "+cash(d.earnings),"Tab");
    if(S.showMeter&&S.view!==2)a+=tile(tag(S.meter.status)+big(cash(S.meter.amount))+(r&&S.meter.status!=="VACANT"?dim(r.fixed!=null?"Fixed":"Meter"):""));
    if(d.fuel<d.capacity*.18)a+=tile('<b class="alert">'+(d.fuel>0?"Low fuel":"Empty")+'</b>'+dim("Tab · Refuel"));
    const card=service(d,r);
    let b=card?tile(card,"card"):"";
    if(S.notice||S.speech && S.phase!=="BOARDING")b+=tile(S.notice?safe(S.notice):"“"+safe(S.speech)+"”","talk");
    if(S.summary)b+=receipt(S.summary);
    update(left,a);update(right,b);
  }
  return {render};
}
