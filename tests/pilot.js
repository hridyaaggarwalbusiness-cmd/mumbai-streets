// Deterministic controller for the browser's #still test entry point.
// Uses the same WASD flags as keyboard events. Staging a stop is kept
// separate from actual driving, and any recoveries are explicitly reported.
(() => {
  const { plan: p, shift: S } = G,
    K = () => G.controls;
  const dt = 1 / 30;
  function check(ok, reason) {
    if (!ok) throw new Error(reason + " / " + JSON.stringify([G.state, S.phase, S.remaining]));
  }
  function tick(n = 1) {
    for (let k = 0; k < n; k++) G.update(dt);
  }
  function input(w = false, s = false, a = false, d = false) {
    Object.assign(K(), { w, s, a, d });
  }
  function key(key) {
    for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { key }));
  }
  function stage(point) {
    input();
    G.place(point);
  }
  function lane(edge) {
    return Math.min(2, p.edges[edge].width * 0.23);
  }
  function stop(id, dir = 1) {
    const t = p.stops[id];
    stage(p.sample(t.edge, t.s, dir, -lane(t.edge)));
  }
  function until(phase, max = 1200) {
    for (let i = 0; i < max && S.phase !== phase; i++) tick();
    check(S.phase === phase, "expected " + phase);
  }
  function collect(first = false, id = 0) {
    check(S.phase === "AVAILABLE", "busy at pickup");
    if (first) {
      input(true);
      while (G.state.s < 189.3 && G.state.v >= 0 && G.state.time < 7) tick();
      input(false, true);
      for (let i = 0; i < 60 && G.state.v > 0.3; i++) tick();
      input();
    } else stop(id, id % 2 === 0 ? 1 : -1);
    until("REQUESTED", 60);
    check(S.ride.from.index === id, "unexpected origin " + S.ride.from.index + " wanted " + id);
    return S.ride;
  }
  function board(negotiate = false) {
    if (negotiate) {
      key("n");
      check(S.phase === "NEGOTIATING", "negotiation failed");
      key("j");
      key("b");
    } else key("e");
    until("BOARDING");
  }
  function path(nav) {
    let pts = [];
    for (const l of nav.legs) {
      const length = Math.abs(l.t - l.s);
      for (let k = 0; k < length; k += 1) {
        const s = l.s + k * l.dir;
        const laneOffset = Math.min(lane(l.edge), 0.35 + Math.min(length - k, k) * 0.12);
        pts.push(p.sample(l.edge, s, l.dir, -laneOffset));
      }
    }
    const l = nav.legs.at(-1);
    pts.push(p.sample(l.edge, l.t, l.dir, -lane(l.edge)));
    return pts;
  }
  function trip(nav = p.route(G.state, S.ride.to)) {
    return {
      nav,
      waypoints: path(nav),
      i: 0,
      stall: 0,
      frames: 0,
      distance: 0,
      collisions: 0,
      stuck: false,
      seen: new Set(),
      recoveries: [],
    };
  }
  const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function drive(t, count = 36000, goal = Infinity) {
    const pts = t.waypoints;
    while (count-- > 0 && S.phase === (t.free ? "AVAILABLE" : "ON_TRIP") && t.i < goal) {
      const m = G.state,
        remaining = t.free ? pts.length - t.i : S.remaining;
      const dist = (i) => Math.hypot(m.x - pts[i].x, m.z - pts[i].z);
      let best = dist(t.i);
      for (let i = t.i + 1, max = Math.min(pts.length, t.i + 14); i < max; i++) {
        const d = dist(i);
        if (d < best) {
          best = d;
          t.i = i;
        }
      }
      // A real reverse manoeuvre preserves contact, traffic and elapsed fares.
      // Only back out after waiting longer than the red-light phase.
      if (pts.length-t.i>4 && t.stall>450 && (t.backouts||0)<8) {
        t.backouts=(t.backouts||0)+1;
        // If a stationary vehicle still occupies the lane, plan a
        // passing line inside the current deck and merge back afterwards.
        const bend= t.backouts%2 ? -1 : 1;
        if(p.edges[m.edge].width>=7&&t.backouts<=4){
          for(let n=0;n<29&&t.i+n<pts.length-6;n++){
            const point=pts[t.i+n];
            if(point.edge!==m.edge)break;
            const u=Math.min(1,(n+3)/8,(29-n)/8);
            const across=bend<0?.44:-.34;
            pts[t.i+n]=p.sample(point.edge,point.s,point.dir,-lane(point.edge)+u*(lane(point.edge)+across*(p.edges[m.edge].width-2)));
          }
        }
        input(false,true,false,false);
        for(let steps=0;steps<36;steps++){
          if(steps===25)input(false,true,bend>0,bend<0);
          tick();t.distance+=S.distance;t.collisions+=+S.hit;t.frames++
        }
        t.i=Math.max(0,t.i-3);t.stall=0;input();continue;
      }
      if (t.stall > 720 || best > 13 || t.frames > 80000) {
        input();
        t.stuck = true;
        return;
      }
      const atEnd = pts.length - t.i < 20;
      const look = pts[Math.min(t.i + Math.floor(4 + m.v * 0.42), pts.length - 1)];
      const delta = diff(Math.atan2(look.x - m.x, m.z - look.z), m.heading);
      const ahead = pts[Math.min(t.i + 19, pts.length - 1)];
      const bend = Math.abs(diff(ahead.heading, m.heading));
      // A blocked road used to cause the pilot to keep driving at
      // 3.5 m/s, ramming every stopped bus until its signal cleared.
      const gap = G.population.proximity(m.x,m.z,m.y,m.heading).gap ?? Infinity;
      const target = Math.min(Math.max(t.stall>105?1.4:0, Math.sqrt(10*Math.max(0,gap-.52))), atEnd
        ? Math.sqrt(Math.max(0, 14 * (remaining - 0.6)))
        : S.blocked
          ? 3.5
          : bend > 0.54
            ? 3.4
            : bend > 0.19
              ? 6
              : 9.5);
      const steering = Math.abs(delta) > 0.035;
      input(m.v < target - 0.1, m.v > target + 0.4, steering && delta < 0, steering && delta > 0);
      tick();
      t.frames++;
      t.seen.add(m.edge);
      t.distance += S.distance;
      t.collisions += +S.hit;
      if (t.distance - (t.last || 0) > 1) {
        t.last = t.distance;
        t.stall = 0;
      } else t.stall++;
    }
    input();
  }
  function summary(t) {
    return {
      i: t.i,
      length: t.nav.length,
      stuck: t.stuck,
      reverseManoeuvres: t.backouts||0,
      actual: t.distance,
      collisions: t.collisions,
      frames: t.frames,
      edges: [...t.seen],
      state: G.state,
      phase: S.phase,
      remaining: S.remaining,
    };
  }
  function pay() {
    const { data: d } = S.money,
      before = { ...d },
      r = S.ride;
    until("ARRIVED");
    until("PAYMENT");
    until("EXITING");
    until("AVAILABLE");
    check(d.rides === before.rides + 1 && d.completed === before.completed + 1, "payment count");
    check(d.savings === before.savings + S.summary.total + S.summary.bonus, "savings");
    check(d.cash + d.upi === before.cash + before.upi + S.summary.total, "fare amount");
    S.money.pay(r);
    check(
      d.rides === before.rides + 1 && d.savings === before.savings + S.summary.total + S.summary.bonus,
      "duplicate fare",
    );
    return {
      id: r.id,
      from: r.from.name,
      to: r.to.name,
      areas: [r.from.district, r.to.district],
      payment: r.payment,
      count: r.count,
      charge: r.total,
      tip: r.tip,
      weather: r.weather,
      price: r.fixed === null ? "meter" : "fixed",
      savings: d.savings,
      expected: r.length,
      recorded: r.tripDistance,
    };
  }
  window.testPilot = {
    key,
    collect,
    board,
    tick,
    until,
    drive,
    trip,
    summary,
    stop,
    stage,
    pay,
    check,
    input,
  };
})();
