// Grounded pedestrians, four baked stride keys, and a grazing cow. All share one atlas.
let rocketModels, rocketSkin;
function loadRocketModels() {
  const data = BIN.crowd,
    b = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let cursor = 0;
  const read = () => {
      cursor += 2;
      return b.getUint16(cursor - 2, true);
    },
    s16 = () => {
      cursor += 2;
      return b.getInt16(cursor - 2, true);
    },
    attr = (d, n) => new T.BufferAttribute(d, n);
  const mask = img("crowdMask");
  mask.colorSpace = T.NoColorSpace;
  rocketSkin = mat(0xffffff, 0.87, 0, {
    map: img("crowd"),
    alphaTest: 0.41,
    alphaMap: mask,
    side: T.DoubleSide,
  });
  rocketModels = Array.from({ length: 9 }, (_, i) => {
    const nv = read(),
      nt = read(),
      base = new T.BufferGeometry();
    const pos = new Float32Array(nv * 3),
      norm = new Float32Array(nv * 3),
      uv = new Float32Array(nv * 2);
    for (let j = 0; j < nv; j++) {
      for (let k = 0; k < 3; k++) pos[j * 3 + k] = s16() / 10000;
      uv[j * 2] = read() / 65536;
      uv[j * 2 + 1] = 1 - read() / 65536;
      for (let k = 0; k < 3; k++) norm[j * 3 + k] = b.getInt8(cursor++) / 127;
    }
    base.setAttribute("position", attr(pos, 3));
    base.setAttribute("normal", attr(norm, 3));
    base.setAttribute("uv", attr(uv, 2));
    base.setIndex(attr(Uint16Array.from({ length: nt }, read), 1));
    if (i === 8) return { base };
    const count = read(),
      keys = Array.from({ length: 4 }, () =>
        Float32Array.from({ length: count * 3 }, () => s16() / 10000),
      );
    const ids = Uint16Array.from({ length: nv }, read);
    return {
      base,
      frames: keys.map((key) =>
        Float32Array.from(pos, (_, j) => key[ids[(j / 3) | 0] * 3 + (j % 3)]),
      ),
    };
  });
}
function person(p, x, y, z, yaw = 0, i = 0, walk = false) {
  if (!rocketModels) loadRocketModels();
  const id = Math.abs(i | 0),
    { base, frames } = rocketModels[id % 8],
    g = group(p, x, y, z);
  g.rotation.y = yaw;
  const r = rng((id * 3479 + 1543) >>> 0),
    a = 0.93 + r() * 0.105,
    b = 0.95 + r() * 0.16;
  g.scale.set(b, a, b);
  footprint(g, 1.1, 1.1, [
    [0, 0, 0.56, 0.5, 0.72, 0.25],
    [-0.11, 0, 0.18, 0.32, 0.81, 0.084],
    [0.11, 0, 0.18, 0.32, 0.81, 0.084],
  ]);
  const geo = walk ? base.clone() : base;
  mesh(g, geo, rocketSkin);
  if (walk) {
    const pos = geo.attributes.position;
    pos.setUsage(T.DynamicDrawUsage);
    geo.boundingSphere = new T.Sphere(new V(0, 0.9, 0), 1.2);
    g.userData.walk = (phase) => {
      let tick = (phase * 2) / Math.PI,
        i = Math.floor(tick),
        f = tick - i;
      const p = frames[i & 3],
        q = frames[(i + 1) & 3],
        t = frames[(i + 2) & 3],
        s = frames[(i + 3) & 3];
      // Periodic cubic interpolation avoids the knee snapping at contact.
      let f2 = f * f,
        f3 = f2 * f,
        A = 1 - 2.5 * f2 + 1.5 * f3,
        B = 0.5 * f + 2 * f2 - 1.5 * f3,
        C = 0.5 * (f3 - f2),
        D = f2 - 0.5 * (f3 + f);
      for (let j = 0; j < pos.array.length; j++)
        pos.array[j] = A * p[j] + B * q[j] + C * t[j] + D * s[j];
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };
    g.userData.walk(0);
  }
  return g;
}
function cow(p, x, y, z, yaw = 0) {
  if (!rocketModels) loadRocketModels();
  const g = group(p, x, y, z);
  g.rotation.y = yaw;
  mesh(g, rocketModels[8].base, rocketSkin);
  footprint(g, 1.9, 3.7, [
    [0, 0, 1.12, 2.41, 0.74, 0.4],
    [0, 0, 0.57, 1.9, 0.55, 0.33],
    ...[-1, 1].flatMap((s) => [-1, 1].map((l) => [s * 0.19, l * 0.63, 0.22, 0.3, 0.8, 0.115])),
  ]);
  return g;
}
let pigeonTemplate;
function pigeon(p) {
  if (!pigeonTemplate) {
    const core = new T.Group(),
      wings = [];
    function plumage(m, x, y, z, w, h, d, angle = 0) {
      const a = mesh(
        core,
        geom("birdEllipsoid", () => new T.SphereGeometry(1, 8, 6)),
        m,
        x,
        y,
        z,
      );
      a.scale.set(w, h, d);
      a.rotation.x = angle;
    }
    plumage(0x84919f, 0, 0.102, -0.017, 0.054, 0.062, 0.109, -0.34);
    plumage(0x314c52, 0, 0.16, 0.05, 0.039, 0.058, 0.036, 0.26);
    plumage(0x44475c, 0, 0.207, 0.066, 0.033, 0.034, 0.04);
    plumage(0x343948, 0, 0.068, -0.135, 0.042, 0.011, 0.075, -0.18);
    plumage(0x34363d, 0, 0.202, 0.114, 0.009, 0.007, 0.024, 0.16);
    plumage(0xd9d2bd, 0, 0.207, 0.103, 0.011, 0.008, 0.009);
    for (const sign of [-1, 1]) {
      plumage(0xec9424, 0.029 * sign, 0.212, 0.077, 0.005, 0.005, 0.005);
      plumage(0x161415, 0.032 * sign, 0.212, 0.078, 0.003, 0.003, 0.003);
      const foot = [0.021 * sign, 0.005, -0.012];
      rod(core, 0xad645a, foot, [sign * 0.021, 0.067, -0.024], 0.004, 5);
      for (let j = -1; j <= 1; j++)
        rod(core, 0xa2564d, foot, [foot[0] + 0.014 * j, 0.003, 0.014], 0.0023, 4);
      const w = new T.Group();
      w.position.set(0.035 * sign, 0.131, 0.014);
      const tip = geom("pigeonWing", () => new T.SphereGeometry(1, 7, 4));
      for (let j = 0; j < 7; j++) {
        const f = j / 6,
          a = mesh(
            w,
            tip,
            [0x515663, 0x737d8f, 0x404553, 0x949daa, 0x434552, 0x757d8e, 0x454955][j],
            sign * (0.121 - 0.046 * f),
            -0.003 * j,
            -0.006 - 0.114 * f,
          );
        a.rotation.y = sign * (0.09 + 0.83 * f);
        a.scale.set(0.131 - 0.042 * f, 0.009, 0.024);
      }
      const shoulder = mesh(w, tip, 0x959cab, sign * 0.066, 0.002, -0.026);
      shoulder.scale.set(0.103, 0.016, 0.055);
      wings.push(bake(w));
    }
    pigeonTemplate = { core: bake(core), wings };
  }
  const g = group(p),
    c = pigeonTemplate.core.clone(),
    pair = pigeonTemplate.wings.map((w) => w.clone());
  g.add(c, ...pair);
  g.userData.flap = (angle) => {
    const fold = angle == null ? 1 : 0;
    pair.forEach((wing, index) => {
      const sign = index ? 1 : -1;
      wing.rotation.set(
        -0.27 * fold,
        sign * 1.52 * fold,
        fold ? -0.38 * sign : sign * angle,
        "YXZ",
      );
      wing.scale.set(1 - fold * 0.34, 1, 1 - fold * 0.64);
    });
    c.rotation.x = fold ? 0 : 0.17;
  };
  g.userData.flap(null);
  return g;
}
