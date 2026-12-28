// Share the baked Kaveri freight lorry and its contact shadow. Only the paint,
// destination signs and lamps differ. No textures are made on a weather change.
function makeTrucks() {
  const halo = tex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, a] of [[0,1],[.065,.85],[.14,.39],[.32,.15],[.6,.052],[1,0]])
      g.addColorStop(p, 'rgba(255,222,148,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const convoy = [17.5, 45].map((start, i) => {
    const g = place(routes[1], scene, 0, 0, 0, PI);
    g.visible = false;
    for (const o of g.children) {
      const m = o.material;
      if (m?.emissive?.getHex() === 0x775326) {
        o.material = m.clone();
        o.material.emissive.setRGB(7, 5, 2.4);
      }
      if (i && m?.vertexColors) {
        const col = o.geometry.attributes.color;
        const teal = new T.Color(0x167b82), red = new T.Color(0xbe4729);
        const paint = new T.Color();
        for (let j = 0; j < col.count; j++) {
          paint.fromBufferAttribute(col, j);
          if (Math.abs(paint.g - teal.g) + Math.abs(paint.b - teal.b) < .0001) {
            if (o.geometry.attributes.color === col) o.geometry = o.geometry.clone();
            o.geometry.attributes.color.setXYZ(j, red.r, red.g, red.b);
          }
        }
      }
    }
    if (i) plane(g, txt('KONKAN  EXPRESS', '#721f19', '#fff8cc'), 0, 2.838, -3.782, 2.19, .248).rotation.y = PI;
    const glow = new T.MeshBasicMaterial({
      transparent: true, map: halo, blending: T.AdditiveBlending,
      depthWrite: false, fog: false, side: T.FrontSide,
    });
    const pool = glow.clone();
    pool.opacity = .38;
    pool.fog = true;
    for (const s of [-1, 1]) {
      plane(g, glow, .802 * s, .907, -3.79, 2.18, 1.72).rotation.y = PI;
      plane(g, pool, .89 * s, .025, -6.4, 3.0, 8.2).rotation.x = -PI / 2;
    }
    return {g, start, glow};
  });
  // Match the opposing lane's pace and stagger the existing bus and bikes
  // between pairs of lorries. Their original paths resume on the next dry frame.
  const oncoming = vehicles.filter(o => o.dir < 0);
  return (active) => {
    if (!active) {
      for (const {g} of convoy) g.visible = false;
      return;
    }
    const travel = z + time * 3.75;
    function position(g, d, wide) {
      g.visible = d > -37 && d < 81;
      if (!g.visible) return;
      const lane = 1.94 + .09 * Math.sin((d + z) * .24);
      const clearance = wide ? 2.24 : 1.34;
      const shift = Math.max(0, clearance - Math.abs(lane - x)) * clamp((15 - Math.abs(d)) / 9, 0, 1);
      g.position.set(lane + (lane < x ? -shift : shift), 0, -z - d);
      if (view === 3 && Math.abs(d) < 6 && (g.position.x - x) * sideSign > 0) g.visible = false;
    }
    for (const {g, start, glow} of convoy) {
      const d = mod(start - travel + 39, 125.5) - 39;
      position(g, d, true);
      glow.opacity = 1.53 * Math.exp(-.00105 * d * d);
    }
    let offset = 0;
    for (const {g, n, z: start} of oncoming) {
      if (n === 1) { g.visible = false; continue; }
      const slot = Math.floor(start / 251) * 251 + [81, 109, 207][offset++ % 3];
      position(g, mod(slot - travel + 45, 753) - 45, n === 0);
    }
  };
}
