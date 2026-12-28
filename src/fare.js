// The passenger's quote and the dashboard use the same tariff.
function makeFare(S) {
  const display = cockpitRoot.userData.fareDisplay;
  const meter = S.meter = { status: "VACANT", amount: 0 };
  let lastFace = "";
  const base = metres => 25 + Math.round(metres * 5 / 100);
  function extras(R, price) {
    return R.caseFee + Math.round(price * (R.rainPercent + R.nightPercent) / 100);
  }
  function tally(R) {
    if (R.fixed != null) {
      // All inclusive. Never add a second surcharge or waiting fee at payment.
      R.waitFee = R.extras = 0;
      R.total = R.price = R.fixed;
      return;
    }
    R.price = base(R.billable);
    R.waitFee = 2 * Math.floor((R.waitSeconds + 1e-7) / 30);
    R.extras = extras(R, R.price);
    R.total = R.price + R.extras + R.waitFee;
  }
  function start(R) {
    R.weather = S.weather;
    R.rainPercent = R.weather === 9 ? 15 : 0;
    R.nightPercent = R.weather === 9 ? 10 : 0;
    R.caseFee = R.luggage === "case" ? 5 : 0;
    R.billable = R.waitSeconds = R.stopped = R.round = 0;
    R.inTalks = false;
    const price = base(Math.max(0, R.to.z - S.z));
    R.expected = price + extras(R, price);
    R.offer = R.expected + (R.premium ? 4 : R.preference === "bargain" ? -3 : 0);
    R.fixed = R.preference === "meter" ? null : R.offer;
    R.counter = Math.max(R.expected, R.offer);
    tally(R);
  }

  function negotiate(R, key) {
    if (!R.inTalks) {
      R.inTalks = true;
      S.say(R.preference === "meter" ? "What would you charge flat?" : "What’s your price?");
      return "talk";
    }
    if (key === "j" || key === "k") {
      R.counter = clamp(R.counter + (key === "k" ? 1 : -1), Math.max(20, R.expected - 8), R.expected + 20);
      return "talk";
    }
    if (key !== "b" && key !== "n") return "talk";

    R.round++;
    const margin = R.premium ? 6 : R.personality === "generous" ? 4
      : R.personality === "friendly" ? 2 : R.personality === "strict" ? 0 : 1;
    const limit = R.expected + margin;
    if (R.counter <= limit) {
      R.fixed = R.offer = R.counter;
      tally(R);
      S.say("₹" + R.fixed + " fixed. Deal!");
      return "accept";
    }
    if (R.round >= (R.personality === "impatient" ? 2 : 3)) {
      S.say("Too much, sorry.");
      return "reject";
    }
    // The rider moves halfway toward their limit. E accepts this offer,
    // never an unsubmitted edit to the driver's counter.
    R.offer = R.fixed = Math.ceil((R.offer + limit) / 2);
    if (R.preference === "meter") R.preference = "fixed";
    R.counter = R.offer;
    tally(R);
    S.say("Can we do ₹" + R.offer + " flat?");
    return "talk";
  }

  function tick(dt) {
    const R = S.ride;
    if (!R || R.cancelled || S.phase !== "ON_TRIP") return;
    // Charge each stretch of the street only once, even after an overshoot.
    const startZ = R.startZ ?? R.from.z;
    const progress = S.z - startZ;
    R.billable = Math.max(R.billable, Math.min(progress, R.to.z - startZ));
    if (R.fixed == null && Math.abs(S.v) < 0.15 && S.z < R.to.z - 2.3 &&
        progress >= R.billable - 0.25) {
      // Keep partial paid intervals across stops, with five free seconds per stop.
      R.stopped += dt;
      R.waitSeconds += clamp(R.stopped - 5, 0, dt);
    } else R.stopped = 0;
    tally(R);
  }

  // Amber seven-segment glass. Redraw and upload only when the reading changes.
  function paint(status, amount, fixed) {
    const c = display.image.getContext("2d");
    c.save();
    const glass = c.createLinearGradient(0, 0, 0, 208);
    glass.addColorStop(0, "#242d30");
    glass.addColorStop(1, "#100f10");
    c.fillStyle = glass;
    c.fillRect(0, 0, 512, 208);
    c.font = "bold 39px Arial, sans-serif";
    c.fillStyle = "#fff1c9";
    c.fillText(fixed ? "FIXED  ₹" : "FARE  ₹", 22, 44);
    c.textAlign = "right";
    c.fillStyle = status === "VACANT" ? "#84fdb6" : "#ffb55b";
    c.fillText(status, 488, 44);
    c.fillStyle = "#ffbb663a";
    c.fillRect(22, 54, 466, 2);
    c.transform(1, 0, -0.055, 1, 10, 0);
    c.shadowColor = "#ff5200";
    c.shadowBlur = 10;
    c.fillStyle = "#ff8236";
    const bits = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
    const bars = [[8,0,62,14],[63,8,14,49],[63,64,14,49],[8,107,62,14],
                  [0,64,14,49],[0,8,14,49],[8,54,62,14]];
    const digits = amount.toFixed(2);
    let x = (512 - ((digits.length - 1) * 91 + 28)) / 2 + 7;
    for (const digit of digits) {
      if (digit === ".") {
        c.fillStyle="#ffe2a0";c.fillRect(x-6,166,23,24);c.fillStyle="#ff8236";
        x += 28;
        continue;
      }
      bars.forEach(([left, top, w, h], i) => {
        c.globalAlpha = bits[+digit] & (1 << i) ? 1 : 0.065;
        c.fillRect(x + left, 69 + top, w, h);
      });
      c.globalAlpha = 1;
      x += 91;
    }
    c.restore();
    display.needsUpdate = true;
  }
  function render() {
    const R = S.ride;
    const hired = R && !R.cancelled && (S.phase === "BOARDING" || S.phase === "ON_TRIP");
    const stopped = R && !R.cancelled && (S.phase === "ARRIVED" || S.phase === "PAYMENT" || S.phase === "EXITING");
    meter.status = hired ? "HIRED" : stopped ? "STOPPED" : "VACANT";
    meter.amount = hired || stopped ? R.total : 0;
    const fixed = (hired || stopped) && R.fixed != null;
    const face = meter.status + meter.amount + (fixed ? "F" : "M");
    if (lastFace === face) return;
    paint(meter.status, meter.amount, fixed);
    lastFace = face;
  }

  // Passenger-side placard clipped to the chrome grab rail. The abstract
  // printed mosaic contains no QR payload, account, link or payment details.
  const placard = group(hero, -.26, 1.06, .174);
  placard.rotation.y=-.62;
  placard.scale.setScalar(1.18);
  const print = tex(240, 304, c => {
    const dark = "#103947", paper = "#fff9e4";
    c.fillStyle = paper;
    c.fillRect(0, 0, 240, 304);
    c.fillStyle = dark;
    c.fillRect(0, 0, 240, 64);
    c.textAlign = "center";
    c.fillStyle = paper;
    c.font = "italic bold 57px Arial";
    c.fillText("UPI", 120, 52);
    c.fillStyle = "#ec9135";
    c.fillRect(0, 64, 120, 7);
    c.fillStyle = "#209880";
    c.fillRect(120, 64, 120, 7);
    c.fillStyle = dark;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if ((x * y + 3 * y + 7 * x + x * x) % 11 < 6)
          c.fillRect(40 + x * 10, 85 + y * 10, 10, 10);
      }
    }
    for (const [x, y] of [[40, 85], [150, 85], [40, 195], [150, 195]]) {
      c.fillStyle = paper;
      c.fillRect(x - 6, y - 6, 62, 62);
      c.fillStyle = dark;
      c.fillRect(x, y, 50, 50);
      c.fillStyle = paper;
      c.fillRect(x + 10, y + 10, 30, 30);
      c.fillStyle = dark;
      c.fillRect(x + 17, y + 17, 16, 16);
    }
    c.font = "bold 32px Arial";
    c.fillText("DEMO", 120, 286);
  });
  plane(placard, mat(0xffffff, 0.53, 0, {map: print}), 0, 0, 0, 0.12, 0.152).castShadow = false;
  render();
  return { start, negotiate, tick, render };
}
