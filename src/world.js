const hero = group(scene),
  car = group(hero);
const wheels = [];
auto(car, hero);
const handlebar=hero.getObjectByName("Handlebar");
bake(car);
const feet = new Map();
function footprint(p, w, d, patches) {
  const key = w + " " + d;
  if (feet.has(key)) {
    let m = feet.get(key).clone();
    p.add(m);
    return m;
  }
  let paint = tex(256, 384, (c) => {
    c.translate(128, 192);
    c.scale(256 / w, 384 / d);
    for (let [x, z, b, h, opacity, blur] of patches) {
      let x1 = x - b / 2,
        z1 = z - h / 2;
      c.fillStyle = "rgba(9,6,9," + opacity + ")";
      for (let j = 0; j < 16; j++) {
        let grow = (blur * (j - 7)) / 8;
        c.globalAlpha = 0.068;
        c.fillRect(x1 - grow, z1 - grow, Math.max(b + grow * 2, 0), Math.max(h + grow * 2, 0));
      }
    }
  });
  let g = plane(
    p,
    new T.MeshBasicMaterial({
      map: paint,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -1,
    }),
    0,
    0.012,
    0,
    w,
    d,
  );
  g.rotation.x = -PI / 2;
  g.castShadow = false;
  g.receiveShadow = false;
  feet.set(key, g);
  return g;
}
footprint(hero, 3.0, 4.3, [
  [0, 0.1, 1.66, 2.96, 0.55, 0.62],
  [0, 0.18, 1.29, 2.35, 0.77, 0.33],
  [0, 0.13, 0.99, 2.37, 0.65, 0.23],
  ...[-0.613, 0.613, 0].flatMap((a) => [
    [a, a ? 0.93 : -1, 0.24, 0.48, 0.97, 0.115],
    [a, a ? 0.93 : -1, 0.144, 0.202, 1, 0.07],
  ]),
]);
const cockpitRoot = group(scene),
  reflection = new T.WebGLRenderTarget(512, 212);
reflection.texture.repeat.x = -1;
reflection.texture.offset.x = 1;
const instrument =
  typeof cockpit === "function" ? cockpit(cockpitRoot, reflection.texture) : () => {};
const {plan}=api;
const shutters=[],kerbside=[],parkedBikes=[],blocks=[],walkers=[],vehicles=[],birds=[],routes=[];
const yieldFrame=()=>new Promise(r=>setTimeout(r,1));
function place(g,p,x,y,z,theta=0){
 const m=g.clone();p.add(m);m.position.set(x,y,z);m.rotation.y=theta;return m;
}
for(let i=0;i<34;i++){
  const g=person(scene,0,0,0,0,i%8,true);g.visible=false;walkers.push({g});
}
const marketCow=cow(scene,0,0,0);
for(let i=0;i<6;i++)birds.push(pigeon(scene));
if (typeof traffic === "function") {
  for (let type of ["bus", "truck", "bike", "bike", "bike", "scooter"]) {
    let g = new T.Group();
    traffic(g, type, routes.length);
    bake(g);
    let large = routes.length < 2;
    if (large)
      footprint(g, 3.8, 12, [
        [0, 0, 2.5, type === "bus" ? 9.9 : 7.4, 0.85, 0.49],
        [0, 0, 2.2, type === "bus" ? 9.8 : 7.2, 0.69, 0.35],
      ]);
    else
      footprint(g, 1.6, 2.8, [
        [0, 0, 0.68, 1.95, 0.82, 0.27],
        [0, 0, 0.36, 1.6, 0.5, 0.12],
      ]);
    routes.push(g);
  }

  const cityBus=new T.Group();
  traffic(cityBus,'bus',1);bake(cityBus);
  cityBus.add(routes[0].children.at(-1).clone());
  for(let i=0;i<18;i++){
    const n=[2,3,5,0,4,5,2,1,3][i%9];
    const g=place(n===0&&i>8?cityBus:routes[n],scene,0,0,0);
    g.visible=false;vehicles.push({g,dir:i%2?1:-1,n});
  }
}
const park=new T.Group();traffic(park,'parked',7);bake(park);
park.variants=[park,...[2,5].map(i=>{
 const bike=new T.Group();traffic(bike,'parked',i);bake(bike);return bike;
})];
const lighting=api.lighting(plan);
const road=api.createRoads(scene,plan,IMG);
// Keep a parked template before passengers and weather attachments are installed.
const stand=hero.clone();
const town=api.streets(scene,api,catalog,IMG,park,tree,person,stand,routes[0],road);
const rail=api.railway(scene,api);
const terrainView=api.landscape(scene,api,IMG);
const plazas=api.plazas(scene,api,person,routes);
road.materials[1].onBeforeCompile=shader=>terrainView.groundLight(shader);
const population=api.commuters(plan,vehicles,walkers,birds,marketCow,api.green);
const gps=api.atlas(plan);
el('task').textContent='Opening Local 01 · Neem Colony';
el('line').style.width='90%';
await yieldFrame();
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
