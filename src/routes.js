function makeRoute(S) {
  // These are the boards on the left in world.js. The open part of each
  // 24 m block is beyond its carts. Leave extra space for the night bikes.
  const stops = [
    "Manik Tailors", "Madhurima Snacks", "Lehariya Textiles", "Khushbu Dupatta",
    "Chandrika Fashion", "Motichoor Sweets", "Gulmohar Sweets", "Shubham Sweets",
    "Sagar Kirana", "Navjeevan Stores", "Champak Bazaar", "Aangan Spices",
    "Kesar Masala", "Neelkamal Spices", "Morni Sarees", "Manik Stitching",
    "Meghdoot Fabrics", "Surmai Utensils", "Jhankar Steel", "Gulbahar Flowers",
    "Phulwari", "Juhi Flowers", "Sunehri Chai", "Anand Chai", "Madhurima North",
  ].map((name, index, all) => ({
    name, index, x: -4.05,
    z: index === 0 ? 18 : 24 * index + (index % 4 === 3 ? 9.5 : 8),
    terminal: index === all.length - 1,
  })).filter(stop=>![10,13,16,19,22].includes(stop.index));
  stops.forEach((stop,i)=>stop.index=i);

  const women = ["Asha", "Nisha", "Fatima", "Sunita", "Leela", "Priya",
                 "Meera", "Kavya", "Diya", "Tara", "Lata", "Farah"];
  const men = ["Rohan", "Imran", "Akash", "Nikhil", "Amit", "Salim",
               "Dev", "Aditya", "Sagar", "Raj", "Kiran", "Joseph"];
  const profiles = [
    // Kind, party size, luggage. The lead passenger speaks for the party.
    ["Family", 3, "case"], ["Office worker", 1, "bag"], ["Students", 2, "bag"],
    ["Shopkeeper", 1, "none"], ["Tourists", 2, "case"], ["Nurse", 1, "none"],
    ["Friends", 3, "none"], ["Teacher", 1, "bag"], ["Shoppers", 2, "bag"],
    ["Senior citizen", 1, "none"], ["Traveller", 1, "case"], ["Colleagues", 2, "none"],
  ];
  const moods = ["friendly", "quiet", "impatient", "talkative",
                 "tired", "generous", "nervous", "strict"];
  let run = 0;
  function offer(from) {
    if (!from || from.terminal) return null;
    const data = S.money.data, day = data.day ?? S.day;
    const i = from.index, first = day === 1 && data.completed < 2 && i === 0, solo = day === 1 && data.completed < 2 && (i === 1 || i === 4);
    // Re-evaluating a hailer or changing camera cannot reroll their offer.
    const seed = Math.imul((day * 8191) ^ ((i + 1) * 104729) ^ (data.completed>1 ? data.completed*613 : 0), 2654435761) >>> 0;
    const random = rng(seed);
    const pick = (choices) => choices[Math.floor(random() * choices.length)];
    const premium = data.reputation >= 60 && data.rating >= 4 && i >= 5 &&
      (i === 8 || random() < 0.32);
    const [kind, count, luggage] = first ? profiles[0] : solo ? profiles[1]
      : premium ? ["Business guests", 2, "case"] : i === 8 ? profiles[2] : pick(profiles);
    const female = first || (!solo && random() < 0.5);
    const name = first ? "Asha" : pick(female ? women : men);
    const personality = first ? "friendly" : solo ? "quiet"
      : premium ? pick(["generous", "strict", "talkative"]) : pick(moods);
    const hops = first || solo ? 3 : premium ? 5 : pick([2, 3, 3, 4, 5]);
    const to = stops[Math.min(stops.length - 1, i + hops)];
    const preference = first ? "bargain" : solo ? "meter"
      : premium || i === 8 ? "fixed" : pick(["meter", "meter", "fixed", "bargain"]);
    return {
      id: [day, run, data.completed, data.cancelled, i].join("-"),
      seed, from, to, name, female, kind, count, luggage, personality, premium,
      preference, payment: first ? "cash" : solo || premium ? "upi" : pick(["cash", "upi"]),
      patience: first ? 55 : (personality === "impatient" ? 20 : 32) + Math.floor(random() * 12),
      speed: kind === "Senior citizen" ? 0.95 : (personality === "tired" ? 1 : 1.24) + random() * 0.3,
      weather: S.weather, side: -1, missed: false,
    };
  }

  // One destination pin and a matching painted stopping bay, reused across
  // trips. Depth testing keeps both behind traffic and the auto body.
  const marker = group(scene);
  marker.visible = false;
  const pin = new T.Sprite(new T.SpriteMaterial({
    transparent: true, depthWrite: false, fog: false,
    map: tex(128, 160, (c) => {
      c.beginPath();
      c.moveTo(64, 151);
      c.bezierCurveTo(60, 144, 9, 96, 9, 62);
      c.arc(64, 62, 55, PI, TAU);
      c.bezierCurveTo(119, 96, 68, 144, 64, 151);
      c.closePath();
      c.lineWidth = 7;
      c.lineJoin = "round";
      c.strokeStyle = "#123635";
      c.stroke();
      c.fillStyle = "#ffd675";
      c.fill();
      c.fillStyle = "#123635";
      c.beginPath();
      c.arc(64, 62, 36, 0, TAU);
      c.fill();
      c.fillStyle = "#fff8e2";
      for (let row = 0; row < 3; row++)
        for (let col = row % 2; col < 4; col += 2)
          c.fillRect(42 + 11 * col, 45 + 11 * row, 11, 11);
    }),
  }));
  pin.center.y = 0;
  marker.add(pin);
  const bay = plane(marker, new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, polygonOffset: true,
    polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    map: tex(128, 256, (c) => {
      c.fillStyle = "rgba(255,207,95,0.12)";
      c.fillRect(4, 4, 120, 248);
      c.fillStyle = "#ffda78";
      for (const x of [4, 116]) {
        for (const y of [4, 209]) c.fillRect(x, y, 8, 43);
        for (const y of [4, 244]) c.fillRect(x === 4 ? 4 : 85, y, 39, 8);
      }
    }),
  }), -1.94, 0.021, 0, 2.1, 4.75);
  bay.rotation.x = -PI / 2;
  bay.receiveShadow = false;

  function render() {
    const R = S.ride;
    marker.visible = !!(S.hud && R && S.phase === "ON_TRIP");
    if (!marker.visible) return;
    marker.position.z = -R.to.z;
    const size = clamp(Math.abs(R.to.z - S.z) * 0.048, 0.64, 4.8);
    pin.position.set(R.to.x, 1.85 + 0.055 * Math.sin(S.clock * 3), 0);
    pin.scale.set(size * 0.8, size, 1);
  }
  let settled = 0;
  function tick(dt) {
    const R = S.ride;
    S.remaining = R ? R.to.z - S.z : 0;
    if (!R || S.phase !== "ON_TRIP") {
      settled = 0;
      if (R && S.phase === "ARRIVED" && S.age >= 1) S.change("PAYMENT");
      return render();
    }
    const distance = Math.abs(S.remaining);
    const radius = 2.3 + 1e-9;
    R.missed = S.remaining < -radius;
    const safe = distance <= radius && S.x <= -1.05 && Math.abs(S.v) <= 0.32 && !S.doorBlocked;
    settled = safe ? settled + dt : 0;
    if (settled >= 0.35) {
      settled = 0;
      S.change("ARRIVED");
    }
    render();
  }
  function reset() {
    run++;
    settled = S.remaining = 0;
    marker.visible = false;
  }
  return { stops, offer, tick, render, reset };
}
