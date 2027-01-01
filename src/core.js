const T = THREE,
  V = T.Vector3,
  PI = Math.PI,
  TAU = 2 * PI,
  clamp = T.MathUtils.clamp;
const mats = new Map(),
  geos = new Map();
function geom(key, f) {
  if (!geos.has(key)) geos.set(key, f());
  return geos.get(key);
}
function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
function mat(color, rough = 0.75, metal = 0, opts) {
  if (color?.isMaterial) return color;
  let key = [color, rough, metal].join("/");
  if (!opts && mats.has(key)) return mats.get(key);
  let m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...opts });
  if (!opts) mats.set(key, m);
  return m;
}
function mesh(p, g, m, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(g, mat(m));
  o.castShadow = !o.material.transparent;
  o.receiveShadow = true;
  o.position.set(x, y, z);
  p.add(o);
  return o;
}
function box(p, m, x, y, z, w, h, d) {
  let o = mesh(
    p,
    geom("b", () => new T.BoxGeometry()),
    m,
    x,
    y,
    z,
  );
  o.scale.set(w, h, d);
  return o;
}
function plane(p, m, x, y, z, w, h) {
  let o = mesh(
    p,
    geom("p", () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
  );
  o.scale.set(w, h, 1);
  return o;
}
function round(p, m, x, y, z, w, h, d, r) {
  return mesh(
    p,
    geom("r" + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 1, r)),
    m,
    x,
    y,
    z,
  );
}
function ball(p, m, x, y, z, a, b, c) {
  let o = mesh(
    p,
    geom("s", () => new T.SphereGeometry(1, 12, 9)),
    m,
    x,
    y,
    z,
  );
  o.scale.set(a, b, c);
  return o;
}
function cyl(p, m, x, y, z, r, h, n = 12) {
  let o = mesh(
    p,
    geom("c" + n, () => new T.CylinderGeometry(1, 1, 1, n)),
    m,
    x,
    y,
    z,
  );
  o.scale.set(r, h, r);
  return o;
}
function rod(p, m, a, b, r, n = 8) {
  let u = new V(...a),
    v = new V(...b),
    c = u.clone().lerp(v, 0.5),
    o = cyl(p, m, ...c, r, u.distanceTo(v), n);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), v.sub(u).normalize());
  return o;
}
function torus(p, m, x, y, z, r, t) {
  return mesh(
    p,
    geom("t" + [r, t], () => new T.TorusGeometry(r, t, 8, 32)),
    m,
    x,
    y,
    z,
  );
}
function tex(w, h, f) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function txt(s, bg, fg, w = 512, h = 128, font = "bold 85px Arial") {
  return mat(0xffffff, 0.7, 0, {
    map: tex(w, h, (c) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      c.font = font;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(s, w / 2, h * 0.53, w * 0.94);
    }),
  });
}
function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function img(key) {
  if (!IMG[key]) throw new Error("Missing " + key);
  let t = new T.Texture(IMG[key]);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
const packed = new Map();
function bake(root) {
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert(),
    bins = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let m = o.material,
      g = o.geometry;
    let color =
      m.isMeshStandardMaterial &&
      !m.map &&
      !m.vertexColors &&
      !m.transparent &&
      !m.alphaMap &&
      !m.bumpMap &&
      !m.normalMap &&
      !m.emissive?.getHex() &&
      !m.onBeforeCompile?.prototype;
    if (color) {
      let key = [
        Math.round(m.roughness * 3),
        Math.round(m.metalness * 2),
        m.side,
        m.flatShading,
      ].join();
      if (!packed.has(key)) {
        let n = m.clone();
        n.color.set(0xffffff);
        n.vertexColors = true;
        packed.set(key, n);
      }
      m = packed.get(key);
    }
    if (!bins.has(m)) bins.set(m, []);
    bins.get(m).push(o);
  });
  root.clear();
  for (let [m, list] of bins) {
    let n = 0,
      k = 0;
    for (let o of list) {
      let g = o.geometry;
      n += g.attributes.position.count;
      k += g.index ? g.index.count : g.attributes.position.count;
    }
    let pos = new Float32Array(3 * n),
      nor = new Int16Array(3 * n),
      uv = new Float32Array(2 * n),
      col = m.vertexColors ? new Float32Array(3 * n) : null,
      ix = n > 65534 ? new Uint32Array(k) : new Uint16Array(k),
      j = 0,
      l = 0;
    let a = new V(),
      mm = new T.Matrix4(),
      nm = new T.Matrix3();
    for (let o of list) {
      let g = o.geometry,
        at = g.attributes;
      mm.multiplyMatrices(inv, o.matrixWorld);
      nm.getNormalMatrix(mm);
      let base = j;
      if (!at.normal) g.computeVertexNormals();
      for (let i = 0; i < at.position.count; i++, j++) {
        a.fromBufferAttribute(at.position, i)
          .applyMatrix4(mm)
          .toArray(pos, j * 3);
        a.fromBufferAttribute(at.normal, i)
          .applyNormalMatrix(nm);
        // Normalized signed shorts retain sub-pixel lighting precision.
        nor[j*3]=Math.round(a.x*32767);
        nor[j*3+1]=Math.round(a.y*32767);
        nor[j*3+2]=Math.round(a.z*32767);
        if (at.uv) {
          uv[j * 2] = at.uv.getX(i);
          uv[j * 2 + 1] = at.uv.getY(i);
        }
        if (col) {
          if (at.color) a.fromBufferAttribute(at.color, i).toArray(col, j * 3);
          else o.material.color.toArray(col, j * 3);
        }
      }
      if (g.index) {
        for (let id of g.index.array) ix[l++] = base + id;
      } else for (let i = base; i < j; i++) ix[l++] = i;
    }
    let g = new T.BufferGeometry();
    for (let [key, arr, s] of [
      ["position", pos, 3],
      ["normal", nor, 3],
      ["uv", uv, 2],
      ["color", col, 3],
    ])
      if (arr) g.setAttribute(key, new T.BufferAttribute(arr, s, key==="normal"));
    g.setIndex(new T.BufferAttribute(ix, 1));
    let obj = mesh(root, g, m);
    obj.castShadow = list.some((o) => o.castShadow);
    obj.receiveShadow = list.some((o) => o.receiveShadow);
  }
  return root;
}
