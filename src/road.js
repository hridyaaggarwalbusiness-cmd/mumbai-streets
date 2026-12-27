// Jacaranda trunk and branch scan, spatially sampled foliage clusters
function tree(p, x, y, z, i) {
  const r = rng((i + 1) * 91761),
    root = group(p, x, y - 0.47, z);
  if (!tree.cache) {
    const b = BIN.gulmohar.buffer,
      [n, t, k] = new Uint32Array(b, 0, 3);
    let j = 12;
    function read(len, q) {
      let a = Float32Array.from(new Int16Array(b, j, len), (v) => v / q);
      j += 2 * len;
      return a;
    }
    const trunk = new T.BufferGeometry();
    trunk.setAttribute("position", new T.BufferAttribute(read(n * 3, 2000), 3));
    trunk.setAttribute("uv", new T.BufferAttribute(read(n * 2, 8192), 2));
    trunk.setIndex(new T.BufferAttribute(new Uint16Array(b, j, t * 3), 1));
    j += 6 * t;
    trunk.computeVertexNormals();
    const wood = img("timber");
    wood.wrapS = wood.wrapT = T.RepeatWrapping;
    wood.flipY = false;
    const random = rng(83347),
      leaf = img("leaf").image;
    const canopy = tex(512, 512, (c) => {
      c.translate(256, 256);
      for (let a = 0; a < 19; a++) {
        c.save();
        c.rotate(a * 2.399);
        let len = 80 + random() * 116;
        c.strokeStyle = "#5f4925";
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -len);
        c.stroke();
        for (let l = 0; l < 8; l++) {
          c.save();
          c.translate(0, -len * (0.26 + l * 0.1));
          c.rotate((l % 2 ? 1 : -1) * (0.45 + random() * 0.82));
          let w = 24 + random() * 19;
          c.drawImage(
            leaf,
            Math.floor(random() * 5) * 102,
            0,
            101,
            266,
            -w * 0.5,
            -w * 2.25,
            w,
            w * 2.5,
          );
          c.restore();
        }
        c.restore();
      }
    });
    const P = read(k * 3, 2000),
      a = [],
      col = [],
      uv = [],
      faces = [];
    for (let h = 0; h < k; h++) {
      const pos = new V().fromArray(P, 3 * h),
        angle = random() * 6.28;
      for (let t = 0; t < 2; t++) {
        const q = new T.Euler(random() * 2.4 - 1.2, angle + t * 1.57, random() * 6.28, "YXZ"),
          s = 0.6 + random() * 0.34;
        let base = a.length / 3,
          brightness = (0.88 + random() * 0.58) * (0.64 + pos.y * 0.05);
        for (let [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          a.push(...new V((2 * u - 1) * s, (2 * v - 1) * s, 0).applyEuler(q).add(pos).toArray());
          col.push(brightness, brightness * 1.29, brightness * 0.84);
          uv.push(u, v);
        }
        faces.push(base, base + 1, base + 2, base + 2, base + 3, base);
      }
    }
    const leaves = new T.BufferGeometry();
    for (let [key, data, size] of [
      ["position", a, 3],
      ["color", col, 3],
      ["uv", uv, 2],
    ])
      leaves.setAttribute(key, new T.Float32BufferAttribute(data, size));
    leaves.setIndex(faces);
    leaves.computeVertexNormals();
    tree.cache = [
      trunk,
      mat(0xe1c5aa, 0.95, 0, { map: wood }),
      leaves,
      mat(0xffffff, 0.88, 0, {
        map: canopy,
        vertexColors: true,
        side: T.DoubleSide,
        alphaTest: 0.31,
        emissive: 0x111603,
      }),
    ];
  }
  const [tr, m, lv, l] = tree.cache;
  root.rotation.y = r() * 6.283;
  root.scale.set(0.62 + 0.55 * r(), 0.92 + 0.43 * r(), 0.68 + 0.56 * r());
  const pit = group(p, x, y, z);
  cyl(pit, 0x493126, 0, 0.086, 0, 0.647, 0.2, 12);
  cyl(pit, 0x786353, 0, 0.048, 0, 0.7, 0.16, 12);
  for (let l = 0; l < 12; l++) {
    let a = (l * Math.PI) / 6;
    box(pit, 0x827462, Math.sin(a) * 0.64, 0.148, Math.cos(a) * 0.64, 0.33, 0.16, 0.12).rotation.y =
      a;
  }
  bake(pit);
  const lean = 0.056 * Math.sin(i * 571);
  root.rotation.z = lean;
  let trunkMesh = mesh(root, tr, m);
  trunkMesh.scale.x = trunkMesh.scale.z = 0.86;
  let crown = mesh(root, lv, l);
  crown.scale.set(0.85 + 0.22 * r(), 0.94 + 0.08 * r(), 0.83 + 0.34 * r());
  if (i % 3 === 1) {
    root.scale.y *= 1.12;
    crown.scale.z *= 0.7;
  }
  return root;
}
function road(p, i) {
  if (!road.materials) {
    let surface = img("roadway"),
      normalMap = img("asphaltNormal");
    surface.anisotropy = 8;
    normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping;
    normalMap.colorSpace = T.NoColorSpace;
    normalMap.repeat.set(2, 4);
    let path = tex(512, 1024, (c) => {
      let r = rng(18932);
      c.fillStyle = "#514944";
      c.fillRect(0, 0, 512, 1024);
      for (let j = 0; j < 48; j++)
        for (let k = -1; k < 12; k++) {
          let b = 130 + r() * 35 - (j % 4 === 0 ? 20 : 0);
          c.fillStyle = "rgb(" + b + "," + (b - 14) + "," + (b - 21) + ")";
          c.fillRect(((k + (j % 2) * 0.5) * 512) / 12, (j * 1024) / 48, 41.5, 20.3);
        }
      for (let k = 0; k < 72000; k++) {
        c.fillStyle = k % 2 ? "#362c2026" : "#e6d7b825";
        c.fillRect(r() * 512, r() * 1024, r() * 3, r() * 3);
      }
    });
    path.wrapT = T.RepeatWrapping;
    path.repeat.y = 3;
    road.materials = [
      mat(0xffffff, 0.94, 0, { map: surface, normalMap, normalScale: new T.Vector2(0.29, 0.29) }),
      mat(0xeee6da, 0.89, 0, { map: path }),
    ];
  }
  const r = rng(i * 32871 + 9843);
  function flat(m, x, y, z, w, d) {
    let a = plane(p, m, x, y, z, w, d);
    a.rotation.x = -Math.PI / 2;
    a.castShadow = false;
    return a;
  }
  flat(road.materials[0], 0, 0, 0, 11, 24);
  for (let s of [-1, 1]) {
    flat(road.materials[1], s * 7.25, 0.15, 0, 3.5, 24);
    box(p, 0x564f45, s * 5.61, 0.065, 0, 0.216, 0.13, 24);
    for (let j = 0; j < 32; j++) {
      box(
        p,
        [0x443e37, 0x363631, 0xd39b37, 0xdeab4a][(j % 2) * 2 + Math.floor(r() * 2)],
        s * 5.6,
        0.076,
        (j - 15.5) * 0.75,
        0.211,
        0.156,
        0.744,
      );
    }
    let dz = r() * 18 - 9;
    flat(0x211f1d, s * 5.3, 0.008, dz, 0.36, 0.85);
    for (let k = -6; k <= 6; k++)
      box(p, 0x595551, s * 5.3, 0.009, dz + k * 0.066, 0.34, 0.012, 0.034);
    for (let j = 0; j < 57; j++) {
      let x = s * (5.47 - 0.62 * r() ** 3),
        z = 23.9 * r() - 11.95;
      let a = flat(
        [0x886544, 0xb19746, 0x594333, 0xc2b69e][j % 4],
        x,
        0.005 + r() * 0.003,
        z,
        0.017 + r() * 0.04,
        0.03 + 0.066 * r(),
      );
      a.rotateZ(r() * 6.28);
    }
  }
  if (i % 2) {
    let x = r() * 2.8 - 1.4,
      z = r() * 21 - 10.5;
    cyl(p, 0x413e38, x, 0.003, z, 0.34, 0.01, 24);
    cyl(p, 0x615952, x, 0.007, z, 0.31, 0.01, 24);
    for (let k = -4; k <= 4; k++)
      for (let s of [-1, 1])
        box(p, 0x473f38, x + s * 0.086, 0.013, z + k * 0.052, 0.122, 0.002, 0.015);
  }
}
