// One party owns the passenger models until it leaves or hands them to boarding.
function makeHailers(S) {
  const served = new Set(), stopRadius = 2.3 + 1e-9;
  let party = null, members = [], movement = 0, duration = 0;
  S.leaving = false;
  const wet = () => S.weather === 9;
  const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function clear() {
    party = S.candidate = null;
    S.canStop = S.ready = S.leaving = false;
    members = [];
    movement = duration = 0;
    S.anim.hide();
  }
  function reset() {
    served.clear();
    clear();
  }
  function available(stop) {
    if (stop.terminal || served.has(stop.index)) return false;
    // A stable sample per shift prevents an empty stop rerolling every frame.
    // Every third pickup bay stays busy, even during quiet hours.
    if (stop.index % 3 === 0 || [1, 4, 8].includes(stop.index) || wet()) return true;
    const demand = rng((S.day + 97) * 3571 + stop.index * 11887);
    return demand() < 0.79;
  }
  function waitFor(R) {
    party = R;
    members = Array.from({length: R.count}, (_, i) => {
      const curb=kerb(R.from,i);
      const x=curb.x,z=curb.z;
      return {
        x, z, y: .15, yaw: Math.atan2(S.x - x, -S.z - z), gaze: 0,
        wave: 0, walk: 0, umbrella: +wet(), stride: i * 1.9,
        startX: x, startZ: z,
      };
    });
  }
  function findParty() {
    // tick resumes here after the other controller finishes dropping them off.
    if (party && !S.leaving && served.has(party.from.index)) {
      if (!party.cancelled) served.add(party.to.index);
      clear();
    }
    if(party&&!S.leaving && (party.from.edge!==contact.edge||bayGap(party.from)<-6||bayGap(party.from)>53)) clear();
    if(S.booking&&S.booking.from.edge===contact.edge&&Math.abs(bayGap(S.booking.from))<44){
      if(party?.resident===S.booking.name)return
      clear()
      const r=S.route.offer(S.booking.from)
      waitFor({...r,name:S.booking.name,resident:S.booking.name,count:1,female:S.booking.female,kind:"Neighbour",luggage:"none"})
      return
    }
    if(party)return;
    const stop=S.route.stops.find(t=>t.edge===contact.edge && bayGap(t)>=-stopRadius && bayGap(t)<44 && available(t));
    if(stop)waitFor(S.route.offer(stop));
  }
  function dismiss() {
    if (!party || S.leaving) return;
    if(party.resident)S.booking=null;
    served.add(party.from.index);
    S.leaving = true;
    S.candidate = null;
    S.canStop = S.ready = false;
    movement = duration = 0;
    for (const p of members) {
      p.startX = p.x;
      p.startZ = p.z;
    }
  }
  function tick(dt) {
    const approach = S.phase === 'REQUESTED' || S.phase === 'NEGOTIATING';
    if (!approach && S.phase !== 'AVAILABLE') return;
    S.candidate = null;
    S.canStop = S.ready = false;
    if (!approach && S.money?.data.active === false) {
      if (party) clear();
      return;
    }
    if (approach) {
      if (!party) waitFor(S.ride);
      served.add(party.from.index);
    } else findParty();
    if (!party) return;

    const gap = bayGap(party.from), leaving = S.leaving;
    const waving = !approach && !leaving && gap >= -3.5 && gap <= (wet() ? 28 : 22);
    if (waving) {
      party.weather = S.weather;
      S.candidate = party;
      S.canStop = Math.abs(gap) <= stopRadius && atLeft() && Math.abs(S.v) * 3.6 < 2;
    }

    // Move the whole triangular formation together so a late stop cannot
    // send the front passenger through a companion on the way to the door.
    const c = Math.cos(S.heading), s = Math.sin(S.heading);
    const moving = leaving || approach;
    const safe = leaving || (!S.doorBlocked && Math.abs(S.v) * 3.6 < 2);
    if (moving && !duration) {
      for(const p of members){p.startX=p.x; p.startZ=p.z;}
      const speed = party.speed * (wet() ? 1.23 : 1);
      for (const [i, p] of members.entries()) {
        const dx = [-1.27,-1.58,-2.18][i], dz = [.31,1.32,2.24][i];
        const out=kerb(party.from,i);p.endX = leaving ? out.x : S.x + dx * c - dz * s;
        p.endZ = leaving ? out.z : -S.z + dx * s + dz * c;
        duration = Math.max(duration, Math.hypot(p.endX - p.startX, p.endZ - p.startZ) / speed);
      }
    }
    if (moving && safe) movement += dt;
    const delay = leaving ? 0.37 : 0.14;
    const t = clamp((movement - delay) / Math.max(0.01, duration), 0, 1);
    // Short acceleration and braking ramps with a steady walking section.
    const f = t < 0.1 ? t * t / 0.18 : t > 0.9 ? 1 - (1 - t) ** 2 / 0.18 : (t - 0.05) / 0.9;
    for (const [i, p] of members.entries()) {
      let step = 0;
      // One small step out as the driver notices the raised hand.
      if(!moving){
        const dist=waving?(i?.12:.6):0, h=plan.sample(party.from.edge,party.from.s,arrivalDir(party.from)).heading;
        const dx=p.startX+Math.cos(h)*dist-p.x,dz=p.startZ+Math.sin(h)*dist-p.z;
        const amount=Math.hypot(dx,dz);
        step=Math.min(amount,dt*.79);
        if(amount){p.x+=dx*step/amount;p.z+=dz*step/amount}
        p.stride+=step*5.6;
      }
      if (moving) {
        const nx = p.startX + (p.endX - p.startX) * f;
        const nz = p.startZ + (p.endZ - p.startZ) * f;
        step = Math.hypot(nx - p.x, nz - p.z);
        p.x = nx;
        p.z = nz;
        p.y=.15*(leaving?f:1-f);
        p.stride += step * 5.6;
      }
      const beat = S.clock * 1.48 + i * 2.3 + party.seed % 31;
      const look = Math.atan2(S.x - p.x, -S.z - 0.32 - p.z);
      const scanning = !waving && !moving;
      let facing = scanning ? 0.83 + 0.26 * Math.sin(beat * 0.55) : look;
      if (moving && (leaving || t < 0.91)) {
        facing = Math.atan2(p.endX - p.startX, p.endZ - p.startZ);
      }
      p.yaw += clamp(angle(facing - p.yaw), -dt * 6, dt * 6);
      const gaze = leaving ? 0 : scanning ? 0.39 * Math.sin(beat) : angle(look - p.yaw);
      p.gaze += (clamp(gaze, -0.84, 0.84) - p.gaze) * (1 - Math.exp(-dt * 8));
      const wave = waving && !i ? 0.76 + 0.24 * Math.sin(beat * 2) : 0;
      p.wave += (wave - p.wave) * (1 - Math.exp(-dt * 7));
      const umbrella = wet() ? 1 : 0;
      p.umbrella += (umbrella - p.umbrella) * (1 - Math.exp(-dt * 5));
      const walk = clamp(step / Math.max(0.001, dt), 0, 1);
      p.walk += (walk - p.walk) * (1 - Math.exp(-dt * 14));
      S.anim.pose(party, i, p);
    }
    S.ready = approach && safe && movement >= duration + delay + 0.2;
    if (leaving && t === 1) clear();
  }
  return {tick, dismiss, reset, clear};
}
