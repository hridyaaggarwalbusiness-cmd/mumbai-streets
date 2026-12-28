// Umbrellas attach to local hand positions, so they follow each person's scale and yaw.
function makeUmbrellas() {
  const palette = [0xe1433b, 0x236cae, 0xeaa129, 0x0d927c, 0x692f7a, 0x24334b];
  const paint = (c) => mat(c, 0.38, 0, { side: T.DoubleSide });
  const metal = paint(0x949598), grip = paint(0x251e20);
  const templates = palette.map((color, k) => {
    const dome = new T.Group(), fabric = paint(color);
    const accent = paint(new T.Color(color).lerp(new T.Color(0xffedcb), k === 1 ? 0.67 : 0.06));
    // Cut each gore along curved ribs and lift the hem between the tips.
    for (let panel = 0; panel < 8; panel++) {
      const points = [], faces = [];
      for (let i = 0; i <= 5; i++) {
        for (let j = 0; j <= 4; j++) {
          const a = (panel + j / 4) * PI / 4, u = i / 5;
          const arch = Math.sin(j * PI / 4), r = u * (0.594 - arch * 0.028 * u);
          const h = -u * (0.073 + 0.247 * u) + arch * u ** 5 * 0.044;
          const p = [r * Math.cos(a), h, r * Math.sin(a)];
          if (j === 0 && i > 0) rod(dome, grip, points.slice(-15, -12), p, 0.004, 4);
          if (i === 5 && j > 0) rod(dome, metal, points.slice(-3), p, 0.005, 4);
          points.push(...p);
          const n = i * 5 + j;
          if (i && j) faces.push(n - 6, n - 5, n, n - 6, n, n - 1);
        }
      }
      const canopy = new T.BufferGeometry();
      canopy.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      canopy.setIndex(faces);
      mesh(dome, canopy, panel % 2 ? accent : fabric);
      const angle = panel * PI / 4;
      rod(dome, metal, [0, -0.27, 0], [0.35 * Math.cos(angle), -0.13, 0.35 * Math.sin(angle)], 0.005, 4);
    }
    cyl(dome, grip, 0, 0.025, 0, 0.014, 0.072, 6);
    return bake(dome);
  });
  const pole = new T.Group();
  cyl(pole, metal, 0, 0.5, 0, 0.009, 1, 6);
  cyl(pole, grip, 0, -0.017, 0, 0.021, 0.16, 7);
  bake(pole);
  const entries = [], up = new V(0, 1, 0), axis = new V();
  // Choose poses with forward hands for stationary customers at the kerb.
  const anchors = [[-0.1, 1.16, 0.3], null, null, [-0.06, 1.27, 0.26],
    [0.16, 1.05, 0.59], null, null, [-0.02, 1.26, 0.37]];
  const fit = (e) => {
    const { hand, shaft, dome, point, pos } = e;
    if (pos) hand.fromBufferAttribute(pos, point);
    dome.position.set(hand.x * 0.63, 2.09 + (pos ? (hand.y - 0.82) * 0.52 : 0),
      0.03 + hand.z * 0.33);
    axis.subVectors(dome.position, hand);
    shaft.position.copy(hand);
    shaft.scale.y = axis.length();
    shaft.quaternion.setFromUnitVectors(up, axis.normalize());
    dome.quaternion.copy(shaft.quaternion);
  };
  function attach(g, walking) {
    const body = g.children.find(o => o.material === rocketSkin);
    if (!body) return;
    const id = rocketModels.findIndex(m => m.base === body.geometry);
    if (!walking && !anchors[id]) return;
    const hand = new V(), pos = walking ? body.geometry.attributes.position : null;
    let point = 0;
    if (walking) {
      // Walkers are initially at stride zero. Track the same palm vertex throughout the cycle.
      let best = Infinity;
      for (let i = 0; i < pos.count; i++) {
        hand.fromBufferAttribute(pos, i);
        const d = (hand.x - 0.2) ** 2 + (hand.y - 0.83) ** 2 + (hand.z - 0.21) ** 2;
        if (d < best) { point = i; best = d; }
      }
    } else hand.fromArray(anchors[id]);
    if(!walking) {
      // A paper chai cup rests between the customer's bent hands at dawn.
      const cup=group(g,hand.x,hand.y+.035,hand.z);
      cyl(cup,0xc66531,0,0,0,.044,.107,12);
      cyl(cup,0xeee1cd,0,.054,0,.046,.009,12);
      cyl(cup,0x73351d,0,.059,0,.038,.004,12);
      bake(cup);
      g.userData.cup=cup;
    }
    const root = group(g), dome = templates[entries.length % palette.length].clone();
    const shaft = pole.clone();
    root.add(dome, shaft);
    root.visible = false;
    const entry = { root, dome, shaft, hand, point, pos };
    entries.push(entry);
    fit(entry);
  }
  for (const { g } of walkers) attach(g, true);
  for (const { detail } of blocks)
    for (const g of detail.children)
      if (g.isGroup && Math.abs(g.position.x) < 4.1) attach(g, false);
  const moving = entries.filter(e => e.pos);
  let visible = false;
  return active => {
    if (visible !== active) {
      for (const e of entries) e.root.visible = active;
      visible = active;
    }
    if (active) for (const e of moving) if (e.root.parent.visible) fit(e);
  };
}
