import { distance, metres } from "./places.js";
const asks = [
  "Bhide ko bolna, meeting saat baje hai.",
  "Abdul ko yaad dilaana, soda mein baraf kam.",
];
const exchanges = {
  cricket: [
    ["Ek aur over?", "Haan, par batting meri!"],
    ["Ball scooter ke paas gayi kya?", "Nahi, Pinku ne rok li!"],
    ["Chaar run!", "Arre, boundary ke pehle pakdi thi!"],
  ],
  balcony: [
    ["Aaj subah ki chai yahin piyein?", "Haan, kitni thandi hawa hai!"],
  ],
  watch: [["Gate band kiya?", "Haan, bas doodhwaale ka intezaar hai."]],
  soda: [
    ["Aaj masala soda kaisa hai?", "Thoda aur nimbu hota toh maza aa jaata!"],
    ["Ek aur round?", "Pehle pichhla hisaab toh chuka do."],
  ],
  walk: [["Aaj kitne chakkar hue?", "Bas do, ek aur lagaate hain."]],
  customer: [["Abdul, kal ka akhbaar hai?", "Haan, counter pe rakha hai."]],
  prayer: [["Aarti ka samay ho gaya?", "Bas, do minute mein."]],
  carrom: [["Queen ka cover?", "Pehle striker toh do!"]],
  meeting: [["Kal paani kab aayega?", "Notice board par saat baje likha hai."]],
};
const button = (label, click) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.onclick = click;
  b.style.cssText =
    "padding:8px 12px;border:0;border-radius:7px;background:#ffdb91;color:#193737;font:600 13px system-ui;cursor:pointer";
  return b;
};
export function dialogue(sim, shift, gps, memory, save) {
  const box = document.createElement("aside");
  box.id = "neighbours";
  box.setAttribute("aria-live", "polite");
  box.style.cssText =
    "position:fixed;left:50%;transform:translateX(-50%);bottom:19%;z-index:28;width:max-content;max-width:min(86vw,470px);padding:12px 16px;background:#10282df2;border:1px solid #ffe4af55;border-radius:13px;color:#fff5dd;font:500 15px/1.45 system-ui;box-shadow:0 6px 20px #15132342";
  box.hidden = true;
  document.body.append(box);
  let current = null,
    candidate = null,
    until = 0,
    lastLine = "",
    keys = [],
    ambient = 0,
    answer = null;
  function show(line, options = [], seconds = 4) {
    until = sim.now + seconds;
    lastLine = line;
    box.hidden = false;
    box.replaceChildren(document.createTextNode(line));
    keys = options.map(([, fn]) => fn);
    if (options.length) {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
      options.forEach(([title, fn]) => row.append(button(title, fn)));
      box.append(row);
    }
  }
  function close() {
    if (current) {
      current.talk = false;
      if (current.state === "travel")
        current.agent?.requestMoveTarget(current.to);
      current = null;
      save();
    }
    keys = [];
    box.hidden = true;
    until = 0;
    lastLine = "";
  }
  function say(n, line, change = 0) {
    n.record.trust = Math.max(-5, Math.min(25, n.record.trust + change));
    memory.reputation = Math.max(
      -20,
      Math.min(100, (memory.reputation || 0) + change),
    );
    n.record.last = line;
    n.speaking = 3;
    close();
    show(n.name + " · " + line);
  }
  function talk() {
    const n = candidate;
    if (!n || current) return;
    n.agent?.resetMoveTarget();
    current = n;
    n.talk = true;
    n.speaking = 3;
    const r = n.record,
      repeat = r.visits++ > 0;
    if (memory.errand?.to === n.name) {
      const from = memory.errand.from;
      memory.errand = null;
      memory.people[from].trust += 2;
      say(n, "Achha, " + from + " ka message mil gaya. Shukriya, Arjun!", 2);
      return;
    }
    const options = [
      [
        "1  Kya haal hai?",
        () =>
          say(
            n,
            repeat
              ? "Sab badhiya, Arjun. Tum sunao, aaj kitni sawaari mili?"
              : n.kid
                ? "Aaj match ke baad sab milke soda piyenge!"
                : "Mast! Tum batao, aaj traffic kaisa hai?",
            1,
          ),
      ],
      [
        "2  Madad karun?",
        () => {
          if (memory.errand)
            return say(n, "Pehle " + memory.errand.to + " ko message de dena.");
          const i = n.name === "Bhide" ? 1 : 0;
          memory.errand = { from: n.name, to: i ? "Abdul" : "Bhide" };
          say(n, asks[i]);
        },
      ],
    ];
    if (
      n.start &&
      (memory.reputation ?? 0) > -6 &&
      !shift.ride &&
      shift.money.data.active &&
      !shift.booking
    ) {
      options.push([
        "3  Auto chahiye?",
        () => {
          const from = shift.route.stops[0];
          shift.booking = { name: n.name, from, female: false };
          gps.select(from);
          n.action = "pickup";
          n.state = "travel";
          n.booked = true;
          n.to = metres(sim.points.work);
          n.agent.requestMoveTarget(n.to);
          say(n, "Haan! " + from.name + " par milte hain. Meter se chalenge.");
        },
      ]);
    }
    options.push(["Esc  Phir milenge", close]);
    const intro =
      n.upset || r.trust <= -2
        ? "Arjun, zara aaraam se!"
        : repeat
          ? r.trust > 2
            ? "Arjun, mere dost! Chai piyoge?"
            : "Phir mil gaye, Arjun!"
          : n.line;
    show(n.name + " · " + intro, options, Infinity);
  }
  function key(k) {
    if (current) {
      if (k === "escape" || k === "j") close();
      else if (["1", "2", "3"].includes(k)) keys[Number(k) - 1]?.();
      return true;
    }
    if (k === "j" && candidate) {
      talk();
      return true;
    }
    return false;
  }
  function update(observer, walking, speed, horn, hidden) {
    const t = sim.now;
    if (t > until && lastLine) close();
    if (hidden) {
      close();
      candidate = null;
      return;
    }
    if (current) {
      if (!walking || distance(current.p, observer) > 2.8) close();
      return;
    }
    candidate = null;
    let best = 2.12,
      speaker;
    sim.nearby(observer, 10, (n) => {
      if (n.hidden || !n.model || n.link || n.ride) return;
      const d = distance(n.p, observer);
      const score = d - (memory.errand?.to === n.name ? 2 : 0);
      if (
        walking &&
        d < 2.12 &&
        score < best &&
        Math.abs(n.p.y - observer.y) < 0.9
      ) {
        candidate = n;
        best = score;
      }
      if (d < 8 && (horn || speed > 5.6) && n.cooldown < t) {
        n.cooldown = t + 14;
        n.greet = 3;
        n.upset = true;
        n.record.trust = Math.max(-5, n.record.trust - 1);
        if (!speaker) {
          speaker = n;
          memory.reputation = Math.max(-20, (memory.reputation || 0) - 1);
          n.speaking = 2;
          show(
            n.name +
              " · " +
              (horn
                ? "Arre Arjun, horn mat bajao!"
                : "Dheere, bachche khel rahe hain!"),
            [],
            2,
          );
        }
      }
      if (d < 4 && n.cooldown < t && walking) {
        n.greet = 2.4;
        n.cooldown = t + 24;
      }
      if (
        !speaker &&
        !horn &&
        speed <= 5.6 &&
        d < 8 &&
        n.state === "doing" &&
        n.partner &&
        !n.partner.hidden
      )
        speaker = n;
    });
    if (t < until && !lastLine.startsWith("J  ")) return;
    if (candidate) {
      const n = candidate;
      const label =
        "J  " +
        n.name +
        (n.record.visits ? " · Phir mile, Arjun!" : " · Namaste, Arjun!");
      if (lastLine !== label) show(label, [["Baat karein", talk]], Infinity);
    } else {
      if (lastLine.startsWith("J  ")) close();
      if (t < ambient) return;
      if (answer) {
        const { who, line, expires } = answer;
        answer = null;
        if (t < expires && !who.hidden && who.range < 9) {
          who.speaking = 3;
          show(who.name + " · " + line, [], 3.2);
          ambient = t + 8;
          return;
        }
      }
      if (speaker?.partner) {
        const a = speaker,
          b = a.partner,
          scene = sim.occasion;
        const set = exchanges[a.action] || exchanges.meeting;
        const turn = (a.record.turn = Number(a.record.turn || 0) + 1);
        const lines =
          scene?.id === a.action ? scene.lines : set[(turn - 1) % set.length];
        a.speaking = 3;
        ambient = t + 3.4;
        answer = { who: b, line: lines[1], expires: t + 6 };
        show(a.name + " · " + lines[0], [], 3.3);
      }
    }
  }
  return {
    update,
    key,
    get current() {
      return current;
    },
  };
}
