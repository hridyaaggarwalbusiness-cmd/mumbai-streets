function cockpit(p, reflection) {
  const fix = group(p),
    rnd = rng(18112),
    ink = mat(0x0d1011, 0.72),
    rub = mat(0x191819, 0.83),
    chrome = mat(0xbfb9aa, 0.26, 0.73),
    steel = mat(0x595858, 0.38, 0.68),
    rim = mat(0x2f3131, 0.41, 0.24),
    paint = mat(0xe8a016, 0.36, 0.16),
    char = mat(0x292829, 0.52),
    wine = mat(0x793528, 0.55),
    sand = mat(0xf4cb80, 0.49);
  function pipe(f, m, pts, r) {
    return mesh(
      f,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((q) => new V(...q))),
        pts.length * 4,
        r,
        9,
        false,
      ),
      m,
    );
  }
  function screw(f, x, y, z, r = 0.005) {
    cyl(f, steel, x, y, z, r, 0.004, 12).rotation.x = Math.PI / 2;
    box(f, ink, x, y, z + 0.002, r * 1.45, r * 0.28, 0.0008).rotation.z = rnd() * 3.14;
  }
  const grain = tex(256, 256, (c) => {
    let d = c.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.round(rnd() * 85 + 170);
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(4, 2);
  const vinyl = mat(0x262527, 0.69, 0.04, { map: grain, bumpMap: grain, bumpScale: 0.0007 });
  round(fix, vinyl, 0, 0.339, -0.5, 1.36, 0.225, 0.34, 0.047);
  round(fix, paint, 0, 0.248, -0.512, 1.235, 0.095, 0.095, 0.03);
  round(fix, ink, 0, 0.206, -0.511, 1.14, 0.027, 0.052, 0.012);
  round(fix, char, 0, 0.228, -0.443, 1.3, 0.019, 0.022, 0.009);
  rod(fix, steel, [-0.57, 0.235, -0.422], [0.57, 0.235, -0.422], 0.005);
  for (let s of [-1, 1]) {
    const vec = (x, y, z) => [x * s, y, z];
    const rail = (m, x, z, r) =>
      rod(fix, m, vec(x, 0.27, z), vec(x + 0.02, -0.345, z - 0.178), r, 16);
    rail(paint, 0.528, -0.502, 0.043);
    rail(ink, 0.487, -0.491, 0.016);
    rail(chrome, 0.498, -0.481, 0.0065);
    rail(ink, 0.563, -0.491, 0.014);
    rail(rim, 0.589, -0.465, 0.012);
    for (let i of [0.14, 0.76, 0.83]) {
      let sl = round(
        fix,
        paint,
        ...vec(0.529 + i * 0.02, 0.27 - i * 0.615, -0.459 - i * 0.178),
        0.041,
        0.022,
        0.01,
        0.004,
      );
      sl.rotation.x = 0.282;
      screw(fix, sl.position.x, sl.position.y, sl.position.z + 0.006, 0.006);
    }
    pipe(
      fix,
      ink,
      [
        vec(0.481, 0.038, -0.534),
        vec(0.483, 0.151, -0.5),
        vec(0.457, 0.186, -0.499),
        vec(0.351, 0.198, -0.511),
      ],
      0.013,
    );
    pipe(
      fix,
      ink,
      [
        vec(0.498, -0.137, -0.611),
        vec(0.467, -0.237, -0.634),
        vec(0.422, -0.258, -0.65),
        vec(0.32, -0.263, -0.65),
      ],
      0.014,
    );
    pipe(
      fix,
      ink,
      [
        vec(0.484, -0.264, -0.643),
        vec(0.543, -0.331, -0.551),
        vec(0.571, -0.328, -0.283),
        vec(0.566, -0.333, 0.08),
      ],
      0.026,
    );
    round(fix, vinyl, ...vec(0.57, -0.48, -0.287), 0.039, 0.292, 0.78, 0.018);
    rod(fix, paint, vec(0.57, -0.34, -0.64), vec(0.565, -0.34, 0.093), 0.012);
  }
  round(fix, vinyl, 0, -0.513, -0.57, 1.22, 0.489, 0.222, 0.038);
  round(fix, rub, 0, -0.262, -0.662, 1.11, 0.032, 0.052, 0.013);
  round(fix, paint, 0, -0.294, -0.61, 1.16, 0.063, 0.144, 0.028);
  round(fix, ink, 0, -0.3, -0.534, 1.13, 0.012, 0.015, 0.004);
  round(fix, steel, 0, -0.309, -0.529, 1.135, 0.006, 0.008, 0.003);
  for (let i = -3; i <= 3; i++) screw(fix, i * 0.157, -0.283, -0.54);
  // Driver's sprung wiper arm with lower pivot
  const blade = group(p, -.16, -.268, -.657);
  p.userData.blade = blade;
  const parked = group(blade, .16, .268, .657);
  rod(parked, ink, [-0.16, -0.268, -0.657], [-0.33, -0.182, -0.645], 0.006);
  rod(parked, steel, [-0.22, -0.234, -0.649], [-0.338, -0.174, -0.639], 0.0025);
  rod(parked, ink, [-0.471, -0.143, -0.623], [-0.197, -0.207, -0.647], 0.004);
  rod(parked, char, [-0.43, -0.156, -0.625], [-0.24, -0.199, -0.639], 0.003);
  screw(fix, -0.16, -0.254, -0.639, 0.011);
  // Riveted operator plate
  const badge = group(fix, -0.337, -0.34, -0.454);
  badge.rotation.z = 0.012;
  round(badge, steel, 0, 0, 0, 0.165, 0.053, 0.006, 0.002);
  const placard = tex(512, 150, (c) => {
    c.fillStyle = "#e1c68d";
    c.fillRect(0, 0, 512, 150);
    c.strokeStyle = "#351e16";
    c.lineWidth = 5;
    c.strokeRect(7, 7, 498, 136);
    c.fillStyle = "#392623";
    c.font = "bold 31px Arial";
    c.textAlign = "center";
    c.fillText("MUMBAI   •   PERMIT", 256, 47);
    c.font = "bold 65px Arial";
    c.fillText("MH 02 FN 7621", 256, 117, 390);
    for (let k = 0; k < 2600; k++) {
      c.fillStyle = rnd() < 0.5 ? "#32160644" : "#fffbe52f";
      c.fillRect(rnd() * 512, rnd() * 150, rnd() * 4, rnd() * 6);
    }
  });
  plane(badge, mat(0xffffff, 0.68, 0.1, { map: placard }), 0, 0, 0.0031, 0.16, 0.05);
  for (let side of [-1, 1]) screw(badge, side * 0.071, 0, 0.003, 0.003);
  // An interior mirror with a rounded, bevelled inner lip
  const mir = group(fix, 0.195, 0.133, -0.445);
  mir.rotation.y = -0.34;
  mir.rotation.x = 0.236;
  rod(fix, rim, [0.19, 0.14, -0.465], [0.191, 0.238, -0.495], 0.008);
  round(mir, rub, 0, 0, 0, 0.231, 0.102, 0.026, 0.012);
  round(mir, steel, 0, 0, 0.012, 0.219, 0.091, 0.007, 0.003);
  round(mir, ink, 0, 0, 0.015, 0.216, 0.089, 0.005, 0.002);
  const gm = new T.PlaneGeometry(0.208, 0.082, 18, 10),
    at = gm.attributes.position;
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i),
      y = at.getY(i),
      u = Math.max(0, Math.abs(x) - 0.091),
      v = Math.max(0, Math.abs(y) - 0.028);
    if (Math.hypot(u, v) > 0.013) {
      let k = 0.013 / Math.hypot(u, v);
      at.setXY(i, Math.sign(x) * (0.091 + u * k), Math.sign(y) * (0.028 + v * k));
    }
  }
  mesh(mir, gm, new T.MeshBasicMaterial({ map: reflection, color: 0xd5e3e1 }), 0, 0, 0.018);
  // Strings of flowers looped from the left A-pillar
  const a = group(fix, -0.46, 0.212, -0.47);
  for (let i = 0; i < 16; i++) {
    let t = i / 15,
      x = 0.262 * t,
      y = -0.105 * Math.sin(t * PI),
      z = 0.006 * Math.sin(t * PI),
      r = 0.012 + rnd() * 0.004;
    let honey =
      i % 7 == 0 || i % 7 == 1
        ? [0xa12c16, 0xd43e15]
        : i % 3
          ? [0xe47008, 0xffad09]
          : [0xe69508, 0xffcd1c];
    const flower = new T.IcosahedronGeometry(r, 2);
    for (let j = 0; j < flower.attributes.position.count; j++) {
      let pos = flower.attributes.position,
        v = new V().fromBufferAttribute(pos, j);
      v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 1180 + v.y * 730 + v.z * 1050));
      pos.setXYZ(j, ...v);
    }
    flower.computeVertexNormals();
    mesh(a, flower, honey[1], x, y, z);
    for (let j = 0; j < 7; j++) {
      let q = (2 * PI * j) / 7;
      mesh(
        a,
        new T.IcosahedronGeometry(r * 0.39, 1),
        honey[j % 2],
        x + Math.sin(q) * r * 0.8,
        y + Math.cos(q) * r * 0.8,
        z + r * 0.45,
      );
    }
  }
  for (let j = 0; j < 3; j++)
    ball(a, 0x334621, 0.13 + 0.017 * j, -0.118, 0.004, 0.008, 0.024, 0.004).rotation.z =
      0.45 * j - 0.37;
  // Mechanical meter, backlit digits and trip keys
  const fare = group(fix, 0.359, -0.204, -0.532);
  fare.rotation.y = -0.45;
  fare.rotation.x = -0.346;
  round(fare, ink, 0, -0.077, -0.022, 0.164, 0.065, 0.048, 0.013);
  round(fare, char, 0, 0, 0, 0.219, 0.139, 0.074, 0.014);
  round(fare, rub, 0, 0, 0.037, 0.212, 0.13, 0.012, 0.005);
  round(fare, steel, 0, 0.009, 0.043, 0.188, 0.082, 0.006, 0.002);
  const display = tex(512, 208, (c) => {
    c.fillStyle = "#131b1d";
    c.fillRect(0, 0, 512, 208);
    c.fillStyle = "#e9e3bd";
    c.font = "bold 25px Arial";
    c.fillText("FARE   ₹", 25, 42);
    c.fillText("HIRED", 399, 42);
    c.shadowColor = "#ff6012";
    c.shadowBlur = 9;
    c.fillStyle = "#ff7847";
    c.font = "bold 122px monospace";
    c.fillText("26.00", 110, 165);
  });
  p.userData.fareDisplay = display;
  plane(fare, new T.MeshBasicMaterial({ map: display }), 0, 0.009, 0.0465, 0.184, 0.077);
  for (let j of [-1, 1]) {
    screw(fare, j * 0.097, 0.052, 0.044, 0.0035);
    screw(fare, j * 0.097, -0.052, 0.044, 0.0035);
    pipe(
      fare,
      ink,
      [
        [j * 0.064, -0.066, -0.023],
        [j * 0.068, -0.088, 0.015],
        [j * 0.058, -0.148, 0.022],
      ],
      0.005,
    );
  }
  for (let j = 0; j < 4; j++)
    round(
      fare,
      [0xab3025, 0x4d5958, 0x69826e, 0xd7a02a][j],
      0.069 - j * 0.046,
      -0.045,
      0.044,
      0.026,
      0.011,
      0.008,
      0.003,
    );
  const legends=tex(512,68,c=>{
    c.font="bold 37px Arial"; c.fillStyle="#efdfac"; c.textAlign="center";
    ["SET","RUN","STOP","CLR"].forEach((word,i)=>c.fillText(word,64+128*i,46));
  });
  plane(fare,new T.MeshBasicMaterial({map:legends,transparent:true,depthWrite:false}),
    0,-.031,.051,.183,.014);
  const bars = group(p, 0, -0.308, -0.469),
    body = group(bars);
  const clock = group(body, 0, 0.018, 0.006);
  clock.rotation.x = -0.67;
  round(body, rim, 0, -0.019, 0, 0.23, 0.164, 0.134, 0.045).rotation.x = -0.7;
  round(body, rub, 0, -0.038, 0.016, 0.239, 0.15, 0.127, 0.039).rotation.x = -0.7;
  cyl(clock, rub, 0, 0, 0, 0.082, 0.132, 48).rotation.x = PI / 2;
  cyl(clock, chrome, 0, 0, 0.066, 0.078, 0.009, 48).rotation.x = PI / 2;
  cyl(clock, ink, 0, 0, 0.069, 0.073, 0.009, 48).rotation.x = PI / 2;
  torus(clock, steel, 0, 0, 0.077, 0.072, 0.0028);
  const card = tex(512, 512, (c) => {
    c.fillStyle = "#152020";
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i <= 40; i++) {
      c.save();
      let angle = (i - 20) * 0.112;
      c.rotate(angle);
      c.fillStyle = i > 30 ? "#fa6738" : "#f6ecd1";
      c.fillRect(i % 5 ? -2 : -4, -238, i % 5 ? 4 : 8, i % 5 ? 16 : 29);
      if (!(i % 5)) {
        c.translate(0, -177);
        c.rotate(-angle);
        c.font = "bold 40px Arial";
        c.fillText(i * 2, 0, 0);
      }
      c.restore();
    }
    c.fillStyle = "#eee7bf";
    c.font = "bold 24px Arial";
    c.fillText("km/h", 0, -76);
    c.fillStyle = "#020906";
    c.fillRect(-95, 79, 190, 45);
    c.font = "bold 34px monospace";
    c.fillStyle = "#f9f0d5";
    c.fillText("0 8 5 4 3", 0, 104, 168);
  });
  mesh(
    clock,
    new T.CircleGeometry(0.07, 54),
    new T.MeshBasicMaterial({ map: card, color: 0xe2d8c4 }),
    0,
    0,
    0.074,
  );
  for (let side of [-1, 1]) {
    rod(body, chrome, [side * 0.073, 0, 0], [side * 0.159, 0, 0.006], 0.0115, 18);
    rod(body, chrome, [side * 0.159, 0, 0.006], [side * 0.366, 0, 0.082], 0.0115, 18);
    pipe(
      body,
      ink,
      [
        [side * 0.253, -0.005, 0.042],
        [side * 0.194, 0.016, -0.026],
        [side * 0.137, -0.003, -0.069],
        [side * 0.064, -0.102, -0.07],
      ],
      0.004,
    );
    const clutch = group(body, side * 0.224, 0.002, 0.03);
    clutch.rotation.y = -side * 0.292;
    round(clutch, rub, 0, 0, 0, 0.058, 0.058, 0.064, 0.012);
    round(clutch, rim, 0, 0.008, 0.012, 0.059, 0.044, 0.047, 0.009);
    round(
      clutch,
      side > 0 ? 0xa13425 : 0xafa58c,
      0,
      0.027,
      0.031,
      0.031,
      0.013,
      0.014,
      0.004,
    ).rotation.x = 0.35;
    screw(clutch, 0, 0, 0.036, 0.004);
    rod(clutch, ink, [side * 0.026, 0, 0], [side * 0.189, 0, 0], 0.019, 16);
    for (let j = 0; j < 22; j++) {
      let ring = cyl(clutch, rub, side * (0.033 + j * 0.007), 0, 0, j ? 0.0205 : 0.025, 0.003, 16);
      ring.rotation.z = PI / 2;
    }
    pipe(
      clutch,
      chrome,
      [
        [side * 0.009, 0.008, -0.014],
        [side * 0.03, 0.006, -0.059],
        [side * 0.098, 0.004, -0.072],
        [side * 0.174, 0.003, -0.069],
      ],
      0.004,
    );
    ball(clutch, chrome, side * 0.174, 0.003, -0.069, 0.008, 0.008, 0.008);
  }
  const handGeo = auto.driver.clone(),
    verts = handGeo.attributes.position,
    idx = handGeo.index.array,
    handIds = [];
  for (let q = 0; q < idx.length; q += 3) {
    let i = idx[q];
    if (Math.abs(verts.getX(i)) > 0.18 && verts.getZ(i) < -0.33 && verts.getY(i) > 0.855)
      handIds.push(idx[q], idx[q + 1], idx[q + 2]);
  }
  for (let i = 0; i < verts.count; i++) {
    let x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i);
    verts.setXYZ(i, x * 1.12, y - 1.043, z + 0.646);
  }
  handGeo.setIndex(handIds);
  let hm = mat(0x935131, 0.77, 0.01, { vertexColors: true });
  let skinCol = [];
  for (let i = 0; i < verts.count; i++) {
    let x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i),
      t = 0.8 + 0.14 * Math.sin(168 * x + 17 * z) + 0.07 * Math.cos(y * 120);
    skinCol.push(t, t * 0.92, t * 0.86);
  }
  handGeo.setAttribute("color", new T.Float32BufferAttribute(skinCol, 3));
  handGeo.computeVertexNormals();
  mesh(body, handGeo, hm);
  // The rider curls four fingers around each grip in the two cooler looks.
  const grips = group(bars);
  const skin = mat(0xa65d3d,.62), joint = mat(0x985132,.73);
  for (const s of [-1,1]) {
    const grip = group(grips, s*.224,.002,.03);
    grip.rotation.y = -s*.292;
    const palm = group(grip, s*(s<0?.106:.096),0,0);
    palm.rotation.x = s<0?.02:.14;
    // Loft one continuous palm and wrist, tapering into the knuckles.
    const vertices=[], triangles=[];
    const sections=[[.003,.018,.036,.013],[.022,.015,.044,.023],
      [.039,.013,.044,.025],[.061,.006,.037,.026],[.081,-.002,.034,.027],
      [.105,-.012,.036,.031],[.16,-.039,.043,.038],[.23,-.077,.052,.043]];
    sections.forEach(([z,h,w,r],j)=>{
      for(let i=0;i<18;i++){
        const a=TAU*i/18;
        vertices.push(w*Math.cos(a)+s*.075*z,h+r*Math.sin(a),z);
        const k=j*18+i, next=j*18+(i+1)%18;
        if(j) triangles.push(k-18,next-18,k,k,next-18,next);
      }
    });
    const hand=new T.BufferGeometry();
    hand.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    hand.setIndex(triangles);
    hand.computeVertexNormals();
    mesh(palm,hand,skin);
    for(let i=0;i<4;i++) {
      const a=s*(i-1.5)*.0218, r=[.011,.0115,.0104,.009][i];
      const h=.034-.00145*i, reach=.029-(i===3?.004:0);
      pipe(palm, i%2?joint:skin,[[a,.024,.036],[a,h,.012],
        [a,h-.005,-.015],[a,.006,-reach],[a,-.014,-reach+.004],[a,-.026,-.009]],r);
    }
    pipe(palm,skin,[[-s*.022,.006,.051],[-s*.037,-.005,.031],
      [-s*.045,-.022,.013],[-s*.038,-.027,-.006],[-s*.029,-.021,-.021]],.012);
  }
  bake(grips);
  const needle = group(bars, 0, 0.018, 0.006);
  needle.rotation.x = -0.67;
  const pivot = group(needle, 0, 0, 0.076);
  rod(pivot, new T.MeshBasicMaterial({ color: 0xfc4920 }), [0, -0.015, 0], [0, 0.058, 0], 0.0019);
  cyl(pivot, rim, 0, 0, 0.001, 0.009, 0.006, 16).rotation.x = PI / 2;
  bake(body);
  const originalGrip=body.children.find(o=>o.material===hm);
  p.userData.grip = active => {
    originalGrip.visible=!active;
    grips.visible=active;
  };
  bake(fix);
  // Keep the same packed metals as the original parked assembly.
  bake(parked);
  p.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  return (speed, turn, time) => {
    bars.rotation.y = -turn * 0.15;
    pivot.rotation.z = 2.24 - 0.056 * Math.min(Math.abs(speed), 80);
  };
}
