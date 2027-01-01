function auto(p, root) {
  const PI = Math.PI,
    vinyl = mat(0x312f31,.97,.02,api.scan("hide",.54,3,2)),
    seam = mat(0x373639, 0.65),
    paint = new T.MeshPhysicalMaterial({color:0x191e20,roughness:.32,metalness:.26,
      clearcoat:.84,clearcoatRoughness:.17}),
    yellow = new T.MeshPhysicalMaterial({color:0xf3ab27,roughness:.39,metalness:.18,
      clearcoat:.69,clearcoatRoughness:.24}),
    rubber = mat(0x151618, 0.89),
    black = mat(0x0c0e12, 0.66),
    chrome = mat(0xced0ca, 0.29, 0.74),
    gun = mat(0x656568, 0.34, 0.56),
    ivory = mat(0xeee3c1, 0.36),
    red = mat(0xb2110b, 0.23, 0.14, { emissive: 0x380400 }),
    orange = mat(0xf37813, 0.25, 0.1),
    glass = mat(0x728e96, 0.12, 0.43, {
      transparent: true,
      opacity: 0.21,
      depthWrite: false,
      side: T.DoubleSide,
    });
  // Shell from bent sheet profiles, rolled corners and soft crowns.
  function skin(g, m, rows, mode = "full") {
    let v = [],
      idx = [],
      uv = [],
      n;
    // Cut the fabric into narrow gores, keeping the corners and window
    // jambs common to all adjoining profiles. Tension gathers at the snaps.
    const cloth=m===tar;
    const sections=[];
    for(let i=0;i<rows.length-1;i++){
      const a=rows[i],b=rows[i+1];
      const count=cloth?Math.max(2,Math.ceil((b[0]-a[0])/.049)):1;
      for(let j=0;j<count;j++)sections.push(a.map((x,k)=>T.MathUtils.lerp(x,b[k],j/count)));
    }
    sections.push(rows.at(-1));
    sections.forEach(([y, w, z, a, r], i) => {
      const row=[],corners=cloth?15:12;
      function half(hand){
        const points=[];
        const steps=cloth?Math.ceil((rows[0][2]-rows[0][3])/.05):1;
        for(let j=0;j<steps;j++){
          const t=j/steps;
          const at=a+(z-r-a)*t;
          let gather=0;
          if(cloth){
            const pull=Math.exp(-Math.abs(y-.89)*6.)*Math.min(1,(y-.865)*16);
            const wave=TAU*(at-.232)/.198;
            gather=Math.sin(PI*t)*(.007*Math.sin(12*at+6*y)+.004*Math.sin(31*at-3*y)
              -.015*pull*Math.cos(wave+2*y-1.8)+.004*Math.sin(9*y+21*at));
          }
          points.push([hand*(w+gather),at]);
        }
        for(let j=0;j<=corners;j++){
          const b=j*PI/(2*corners);
          points.push([hand*(w-r*(1-Math.cos(b))),z-r*(1-Math.sin(b))]);
        }
        return points;
      }
      row.push(...half(-1));
      const split=row.length;
      if(cloth&&mode!=="sides"){
        for(let j=1;j<24;j++){
          const x=(w-r)*(j/12-1);
          const flex=.0035*Math.sin(21*x+4*y)*Math.sin(PI*j/24);
          row.push([x,z+flex*(y>1.58?1:.37)]);
        }
      }
      row.push(...half(1).reverse());
      n = row.length;
      row.forEach(([x, s], j) => {
        v.push(x, y, s);
        uv.push((x + (s - z) * Math.sign(-x)) * 0.8 + 0.5, y * 1.1);
        let q = i * n + j;
        if (i && j && !(mode == "sides" && j == split))
          idx.push(q - n - 1, q - n, q, q - n - 1, q, q - 1);
      });
    });
    let G = new T.BufferGeometry();
    G.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    G.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    G.setIndex(idx);
    G.computeVertexNormals();
    mesh(g, G, m);
  }
  function pipe(g, m, r, ...pts) {
    let path = new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a)));
    mesh(g, new T.TubeGeometry(path, Math.max(10, pts.length * 4), r, 7, false), m);
  }
  let double = (m) => {
    let n = m.clone();
    n.side = T.DoubleSide;
    return n;
  };
  let wear = tex(512, 512, (c) => {
    c.fillStyle = "#f7f7f7";
    c.fillRect(0, 0, 512, 512);
    let R = rng(771);
    for (let j = 0; j < 4800; j++) {
      let x = 512 * R(),
        y = 512 * R(),
        w = R() * R();
      c.fillStyle = j % 3 ? "#54433437" : "#fafafac5";
      c.fillRect(x, y, 0.8 + w * 3, 0.4 + R() * 0.9);
      if (j % 44 === 0) {
        c.strokeStyle = "#6b50321d";
        c.lineWidth = R() * 1.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + R() * 33, y + R() * 6);
        c.stroke();
      }
    }
    for (let j = 0; j < 80; j++) {
      let x = 512 * R(),
        y = 512 * R(),
        t = R() * 35 + 3,
        grad = c.createRadialGradient(x, y, 0, x, y, t);
      grad.addColorStop(0, "#64483d21");
      grad.addColorStop(1, "#64483d00");
      c.fillStyle = grad;
      c.fillRect(x - t, y - t, t * 2, t * 2);
    }
  });
  wear.wrapS = wear.wrapT = T.RepeatWrapping;
  paint.map = yellow.map = wear;
  chrome.color.setHex(0xcac5b8);
  chrome.roughness = .23;
  let tar = double(vinyl),
    dy = double(yellow),
    dp = double(paint);
  tar.color.setHex(0x353538);
  tar.normalScale.set(.81,.81);
  tar.roughness=1;
  tar.userData.fabric=true;
  paint.userData.enamel=dp.userData.enamel=yellow.userData.enamel=dy.userData.enamel=true;

  box(p, black, 0, 0.254, 0.08, 1.07, 0.142, 1.86);
  round(p, paint, 0, 0.335, 0.086, 1.196, 0.127, 1.938, 0.044);
  skin(p, dp, [
    [0.315, 0.584, 1.263, 0.21, 0.151],
    [0.355, 0.631, 1.301, 0.18, 0.162],
    [0.52, 0.644, 1.32, 0.16, 0.174],
    [0.796, 0.645, 1.322, 0.16, 0.175],
    [0.855, 0.635, 1.3, 0.16, 0.17],
  ]);
  skin(p, dy, [
    [0.775, 0.647, 1.324, 0.157, 0.175],
    [0.844, 0.641, 1.31, 0.157, 0.17],
    [0.884, 0.62, 1.286, 0.16, 0.17],
  ]);
  skin(p, dp, [
    [0.845, 0.643, 1.311, 0.154, 0.17],
    [0.859, 0.64, 1.307, 0.154, 0.17],
  ]);
  round(p, vinyl, 0, 0.578, 0.79, 1.2, 0.369, 0.839, 0.08);
  round(p, black, 0, 0.776, 0.737, 1.191, 0.142, 0.59, 0.067);
  round(p, vinyl, 0, 1.004, 1.06, 1.139, 0.455, 0.135, 0.064).rotation.x = 0.19;
  for (let x of [-0.28, 0.28]) round(p, seam, x, 0.84, 0.708, 0.504, 0.015, 0.451, 0.008);
  skin(p, tar, [
    [0.865, 0.642, 1.307, 0.17, 0.17],
    [0.98, 0.636, 1.304, 0.17, 0.175],
    [1.213, 0.634, 1.3, 0.17, 0.174],
    [1.264, 0.633, 1.297, 0.17, 0.173],
  ]);
  skin(
    p,
    tar,
    [
      [1.264, 0.633, 1.297, 0.17, 0.173],
      [1.579, 0.613, 1.25, 0.18, 0.153],
    ],
    "sides",
  );
  skin(p, tar, [
    [1.579, 0.613, 1.25, 0.18, 0.153],
    [1.695, 0.593, 1.216, 0.2, 0.162],
    [1.75, 0.57, 1.18, 0.22, 0.171],
  ]);
  // Rubber gasket with rounded rectangular translucent rear window
  let win = group(p, 0, 1.4215, 1.2737);
  win.rotation.x = -0.148;
  function outline(w, h, r, reverse = false) {
    let s = new T.Shape(),
      a = w / 2,
      b = h / 2;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
    return s;
  }
  function frame(m, w, h, r, z) {
    let s = z > 0 ? outline(0.74, 0.278, 0.081) : outline(0.93, 0.326, 0.001);
    s.holes.push(outline(w, h, r));
    mesh(win, new T.ShapeGeometry(s, 7), m, 0, 0, z);
  }
  frame(tar, 0.706, 0.259, 0.065, 0);
  frame(double(seam), 0.708, 0.259, 0.066, 0.002);
  frame(double(black), 0.678, 0.23, 0.054, -0.001);
  mesh(win, new T.ShapeGeometry(outline(0.682, 0.234, 0.054), 7), glass, 0, 0, -0.003);
  // Soft top
  skin(p, tar, [
    [1.643, 0.638, 1.22, -0.902, 0.212],
    [1.671, 0.664, 1.24, -0.919, 0.224],
    [1.714, 0.664, 1.238, -0.912, 0.222],
    [1.771, 0.62, 1.195, -0.888, 0.218],
    [1.82, 0.528, 1.109, -0.828, 0.19],
    [1.845, 0.401, 1.025, -0.759, 0.14],
    [1.855, 0.19, 0.94, -0.681, 0.09],
  ]);
  // Taut rain hood spanning the roof bows. A continuous curved crown
  // overlaps the rolled canvas skirts, with two raised stitched welts.
  function hood(u,t){
    const shoulder=u*u;
    const x=.594*u, z=.132+(.977-.053*shoulder)*t;
    const ribs=.006*Math.cos((z+.1)*12.1)*(1-shoulder);
    const y=1.884-.034*shoulder-.057*shoulder*shoulder-.042*t**8+ribs
        -.012*Math.sin(16*x+z)*Math.sin(3*z)*(1-shoulder);
    return [x,y,z];
  }
  const crown=new T.PlaneGeometry(1,1,36,44);
  const {position,uv:hoodUV}=crown.attributes;
  for(let i=0;i<hoodUV.count;i++){
    const u=2*hoodUV.getX(i)-1,t=1-2*hoodUV.getY(i);
    position.setXYZ(i,...hood(u,t));
    hoodUV.setXY(i,.5+.57*u,.5-.91*t);
  }
  crown.computeVertexNormals();
  mesh(p,crown,tar);
  for(const s of [-1,1]){
    const line=Array.from({length:16},(_,i)=>hood(.64*s,2*i/15-1));
    pipe(p,seam,.006,...line);
    pipe(p,seam,.007,[s*.648,1.688,-.91],[s*.666,1.686,-.12],
      [s*.665,1.699,.93],[s*.623,1.7,1.154],[s*.47,1.7,1.239],[0,1.7,1.24]);
  }
  let nose = group(p);
  nose.rotation.y = PI;
  skin(nose, dp, [
    [1.598, 0.592, 0.94, 0.55, 0.149],
    [1.64, 0.648, 0.969, 0.55, 0.184],
    [1.687, 0.653, 0.954, 0.55, 0.19],
    [1.737, 0.639, 0.929, 0.55, 0.183],
    [1.78, 0.59, 0.899, 0.55, 0.163],
    [1.82, 0.526, 0.835, 0.55, 0.126],
    [1.847, 0.402, 0.771, 0.55, 0.116],
    [1.854, 0.19, 0.684, 0.55, 0.064],
  ]);
  skin(nose, dy, [
    [1.59, 0.592, 0.94, 0.683, 0.149],
    [1.625, 0.642, 0.972, 0.682, 0.184],
    [1.674, 0.652, 0.961, 0.681, 0.19],
  ]);
  skin(nose, dp, [
    [0.337, 0.522, 1.036, 0.53, 0.232],
    [0.427, 0.567, 1.104, 0.52, 0.253],
    [0.618, 0.603, 1.16, 0.55, 0.283],
    [0.775, 0.612, 1.188, 0.6, 0.278],
    [0.883, 0.606, 1.194, 0.635, 0.245],
  ]);
  skin(nose, dy, [
    [0.833, 0.614, 1.196, 0.622, 0.251],
    [0.883, 0.619, 1.212, 0.622, 0.25],
    [0.989, 0.612, 1.207, 0.638, 0.233],
    [1.028, 0.598, 1.183, 0.661, 0.213],
  ]);
  skin(nose, double(black), [
    [1.023, 0.602, 1.19, 0.658, 0.216],
    [1.049, 0.597, 1.178, 0.67, 0.21],
  ]);
  skin(nose, glass, [
    [1.046, 0.595, 1.174, 0.743, 0.21],
    [1.152, 0.594, 1.15, 0.737, 0.204],
    [1.447, 0.583, 1.025, 0.715, 0.187],
    [1.61, 0.574, 0.924, 0.7, 0.166],
  ]);
  skin(nose, double(black), [
    [1.57, 0.577, 0.958, 0.707, 0.173],
    [1.609, 0.586, 0.93, 0.697, 0.169],
  ]);
  round(p, black, 0, 0.912, -0.893, 1.079, 0.236, 0.41, 0.094);
  rod(nose, black, [0.09, 1.049, 1.189], [-0.137, 1.274, 1.115], 0.009);
  rod(nose, black, [-0.316, 1.19, 1.148], [0.034, 1.357, 1.078], 0.011);
  round(nose, chrome, 0, 0.715, 1.187, 0.266, 0.22, 0.065, 0.032);
  ball(nose, ivory, 0, 0.716, 1.215, 0.117, 0.093, 0.041);
  round(nose, black, 0, 0.605, 1.023, 0.223, 0.12, 0.513, 0.054);
  // Pressed front mudguard, rolled edges and a shallow transverse crown.
  const guard=new T.PlaneGeometry(1,1,14,28);
  function mudguard(u,t){
    const a=t*(1.24-.16*u*u);
    const radius=.284-.054*u**4;
    return [.104*u,.23+radius*Math.cos(a),1.029+radius*Math.sin(a)];
  }
  for(let i=0;i<guard.attributes.uv.count;i++){
    const {uv,position}=guard.attributes;
    position.setXYZ(i,...mudguard(2*uv.getX(i)-1,1-2*uv.getY(i)));
  }
  guard.computeVertexNormals();
  mesh(nose,guard,dp);
  for(const hand of [-1,1]){
    const line=Array.from({length:12},(_,i)=>mudguard(.92*hand,i/5.5-1));
    pipe(nose,chrome,.005,...line);
    const ridge=Array.from({length:8},(_,i)=>mudguard(.57*hand,i/3.5-1));
    pipe(nose,paint,.006,...ridge);
  }
  round(nose, black, 0, 0.933, 1.218, 0.376, 0.096, 0.021, 0.009);
  plane(
    nose,
    txt("MH 02 FN 7621", "#ffb71a", "#141315", 512, 128, "bold 77px Arial"),
    0,
    0.933,
    1.23,
    0.362,
    0.084,
  );
  for (let s of [-1, 1]) {
    let a = (x, y, z) => [x * s, y, z];
    pipe(
      p,
      yellow,
      0.029,
      a(0.605, 0.997, -0.672),
      a(0.589, 1.13, -0.674),
      a(0.567, 1.58, -0.693),
      a(0.559, 1.678, -0.71),
    );
    pipe(
      p,
      chrome,
      0.016,
      a(0.59, 0.38, 0.16),
      a(0.627, 0.88, 0.158),
      a(0.63, 1.54, 0.166),
      a(0.604, 1.671, 0.188),
    );
    pipe(
      p,
      seam,
      0.009,
      a(0.639, 1.642, -0.653),
      a(0.65, 1.648, 0.133),
      a(0.644, 1.658, 0.978),
      a(0.579, 1.66, 1.165),
      a(0.423, 1.66, 1.239),
      a(0, 1.66, 1.24),
    );
    pipe(
      p,
      black,
      0.012,
      a(0.648, 0.87, 0.177),
      a(0.65, 0.87, 1.073),
      a(0.606, 0.87, 1.232),
      a(0.455, 0.87, 1.312),
      a(0, 0.87, 1.312),
    );
    rod(p, chrome, a(0.59, 0.949, -0.749), a(0.751, 1.24, -0.842), 0.012);
    let mir = group(p, ...a(0.754, 1.3, -0.842));
    mir.rotation.y = -s * 0.35;
    round(mir, black, 0, 0, 0, 0.165, 0.21, 0.055, 0.027);
    round(mir, gun, 0, 0, 0.024, 0.146, 0.192, 0.02, 0.009);
    round(nose, chrome, ...a(0.456, 0.772, 1.148), 0.122, 0.075, 0.065, 0.027).rotation.y =
      s * 0.57;
    ball(nose, orange, ...a(0.47, 0.772, 1.173), 0.056, 0.033, 0.031);
    box(p, chrome, ...a(0.554, 0.229, -0.128), 0.214, 0.045, 0.619);
    box(p, rubber, ...a(0.577, 0.253, -0.128), 0.174, 0.014, 0.61);
    rod(p, chrome, a(0.612, 0.333, 0.21), a(0.613, 0.333, -0.563), 0.012);
  }
  // Rounded tyre cross-sections with rolled rim, hub nuts, cooling holes and tread
  function wheel(x, z, parts) {
    let geo = new T.LatheGeometry(
      [
        [0.119, -0.043],
        [0.154, -0.059],
        [0.201, -0.058],
        [0.222, -0.048],
        [0.23, -0.026],
        [0.23, 0.026],
        [0.222, 0.048],
        [0.201, 0.058],
        [0.154, 0.059],
        [0.119, 0.043],
      ].map((x) => new T.Vector2(...x)),
      64,
    );
    mesh(parts, geo, rubber, x, 0.23, z).rotation.z = PI / 2;
    cyl(parts,gun,x,.23,z,.13,.102,32).rotation.z=PI/2;
    // Both faces of the steerable front wheel are exposed.
    for(const sign of x===0?[-1,1]:[Math.sign(x)]){
      function axle(m, r, l, dx, y = 0.23, zz = z, n = 32) {
        cyl(parts, m, x + dx * sign, y, zz, r, l, n).rotation.z = PI / 2;
      }
      axle(black, 0.109, 0.017, 0.051);
      axle(chrome, 0.091, 0.018, 0.062);
      axle(gun, 0.043, 0.026, 0.077);
      axle(paint, 0.03, 0.026, 0.089);
      for (let i = 0; i < 8; i++) {
        let th = (i * PI) / 4;
        axle(black, 0.013, 0.005, 0.072, 0.23 + 0.074 * Math.sin(th), z + 0.074 * Math.cos(th), 8);
        if (i % 2)
          axle(chrome, 0.009, 0.019, 0.078, 0.23 + 0.052 * Math.sin(th), z + 0.052 * Math.cos(th), 6);
      }
      for (let j = 0; j < 2; j++) {
        let r = j ? 0.166 : 0.124;
        mesh(
          parts,
          new T.TorusGeometry(r, j ? 0.0025 : 0.007, 5, 36),
          j ? black : chrome,
          x + sign * (j ? 0.059 : 0.052),
          0.23,
          z,
        ).rotation.y = PI / 2;
      }
    }
    for (let j = -1; j <= 1; j++)
      mesh(
        parts,
        new T.TorusGeometry(0.229, 0.0026, 4, 40),
        black,
        x + j * 0.022,
        0.23,
        z,
      ).rotation.y = PI / 2;
    // Each paired tread is part of the rotating wheel, batched by finish.
    for(let j=0;j<34;j++){
      const th=j*TAU/34;
      for(const side of [-1,1]){
        const pad=box(parts,rubber,x+side*.022,.23+.229*Math.cos(th),
          z+.229*Math.sin(th),.043,.006,.016);
        pad.rotation.set(th,.32*side,.095*side);
      }
    }
  }
  // Both rear wheels rotate around the same X axis. Bake each finish
  // once per axle, leaving the steerable front assembly independent.
  for(const z of [-1.029,.929]){
    const axle=group(root,0,.23,z), parts=group(axle,0,-.23,-z);
    wheels.push(axle);
    for(const x of z<0?[0]:[-.606,.606])wheel(x,z,parts);
    bake(parts);
  }
  for (let s of [-1, 1]) {
    let a = (x, y, z) => [x * s, y, z];
    rod(p, chrome, a(0.097, 0.232, -1.025), a(0.095, 0.515, -0.947), 0.023);
    rod(p, gun, a(0.097, 0.322, -1.005), a(0.1, 0.545, -0.937), 0.029);
    // Arch shrouds and broad rear mudflaps
    let arch = new T.CylinderGeometry(0.273, 0.273, 0.151, 32, 1, true, -3.07, 3.0);
    mesh(p, arch, dp, ...a(0.618, 0.232, 0.929)).rotation.z = -PI / 2;
    let pts = [];
    for (let i = 0; i <= 16; i++) {
      let b = (i * PI) / 16;
      pts.push(a(0.687, 0.229 + 0.268 * Math.sin(b), 0.929 + 0.268 * Math.cos(b)));
    }
    pipe(p, paint, 0.024, ...pts);
    pipe(p, chrome, 0.006, ...pts.map(([x, y, z]) => [x + 0.024 * s, y, z]));
    box(p, rubber, ...a(0.597, 0.188, 1.196), 0.164, 0.241, 0.026);
    box(p, gun, ...a(0.597, 0.103, 1.212), 0.147, 0.014, 0.008);
    let lamp = group(p, ...a(0.492, 0.606, 1.32));
    lamp.rotation.y = s * 0.17;
    round(lamp, black, 0, 0, 0, 0.131, 0.28, 0.076, 0.03);
    round(lamp, chrome, 0, 0, 0.028, 0.119, 0.264, 0.036, 0.014);
    for (let [j, c] of [
      [1, orange],
      [0, red],
      [-1, ivory],
    ]) {
      let h = j == 0 ? 0.112 : j == 1 ? 0.066 : 0.044,
        y = j == 0 ? -0.011 : j == 1 ? 0.084 : -0.094;
      round(lamp, c, 0, y, 0.045, 0.104, h, 0.048, 0.021);
      for (let i = 1; i <= 4; i++)
        box(lamp, c, 0, y + h * (i / 5 - 0.5), 0.069, 0.069, 0.005, 0.002);
    }
    for(const y of [-.071,.049]){
      rod(lamp,chrome,[-.051,y,.067],[.051,y,.067],.003,8);
    }
    for(const dx of [-.045,.045]){
      cyl(lamp,gun,dx,.001,.069,.0035,.006,6).rotation.x=PI/2;
    }
    box(p, red, ...a(0.328, 0.739, 1.325), 0.144, 0.022, 0.006);
    box(p, chrome, ...a(0.336, 0.427, 1.324), 0.052, 0.025, 0.018);
    pipe(
      p,
      chrome,
      0.019,
      a(0.615, 0.326, 1.138),
      a(0.56, 0.326, 1.309),
      a(0.42, 0.326, 1.358),
      a(0, 0.326, 1.358),
    );
    box(p, black, ...a(0.334, 0.333, 1.357), 0.056, 0.086, 0.049);
    for (let i = 0; i < 6; i++) {
      let y = 0.716 - 0.038 * i;
      box(p, black, ...a(0.246, y, 1.323), 0.177, 0.024, 0.012);
      box(p, gun, ...a(0.246, y + 0.008, 1.332), 0.177, 0.008, 0.023).rotation.x = 0.45;
    }
    pipe(
      p,
      black,
      0.009,
      a(0.634, 0.894, 0.191),
      a(0.639, 1.205, 0.191),
      a(0.616, 1.563, 0.196),
      a(0.579, 1.709, 0.209),
    );
    pipe(
      p,
      black,
      0.007,
      a(0.635, 0.937, 1.003),
      a(0.641, 1.198, 1.002),
      a(0.621, 1.527, 1.005),
      a(0.593, 1.67, 0.999),
    );
    rod(p, chrome, a(0.592, 0.439, 0.17), a(0.592, 0.768, 0.17), 0.022);
    pipe(
      p,
      chrome,
      0.014,
      a(0.594, 0.765, 0.17),
      a(0.601, 0.784, 0.136),
      a(0.604, 0.782, -0.045),
      a(0.602, 0.735, -0.109),
      a(0.597, 0.573, -0.105),
    );
    box(p, paint, ...a(0.597, 0.519, 0.022), 0.034, 0.286, 0.246);
    box(p, yellow, ...a(0.615, 0.654, 0.023), 0.006, 0.016, 0.231);
    rod(p, chrome, a(0.55, 0.263, 0.015), a(0.463, 0.336, 0.015), 0.017);
    rod(p, chrome, a(0.55, 0.263, -0.363), a(0.463, 0.336, -0.363), 0.017);
    for (let z of [0.232, 0.43, 0.628, 0.826, 1.024]) {
      box(p, black, ...a(0.644, 0.908, z), 0.014, 0.093, 0.024);
      cyl(p, chrome, ...a(0.655, 0.889, z), 0.008, 0.009, 8).rotation.z = PI / 2;
    }
  }
  // Cab interior chrome grab rail
  pipe(
    p,
    chrome,
    0.012,
    [-0.578, 0.773, 0.152],
    [-0.58, 1.073, 0.152],
    [-0.521, 1.105, 0.152],
    [0.521, 1.105, 0.152],
    [0.58, 1.073, 0.152],
    [0.578, 0.773, 0.152],
  );
  for (let j = 0; j < 4; j++) box(p, vinyl, (j - 1.5) * 0.09, 0.946, 0.15, 0.046, 0.221, 0.018);
  // Painted panels, double line pinstriping and Indian floral ornaments
  let label = tex(1024, 256, (c) => {
    c.fillStyle = "#1d1e22";
    c.fillRect(0, 0, 1024, 256);
    c.lineWidth = 4;
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = i ? "#f0b740" : "#de4e26";
      c.strokeRect(11 + i * 10, 11 + i * 10, 1002 - i * 20, 234 - i * 20);
    }
    for (let x of [113, 911]) {
      c.save();
      c.translate(x, 128);
      for (let i = 0; i < 12; i++) {
        c.rotate(PI / 6);
        c.fillStyle = i % 2 ? "#fbab30" : "#ee5026";
        c.beginPath();
        c.ellipse(0, 42, 11, 26, 0, 0, 2 * PI);
        c.fill();
      }
      c.fillStyle = "#ffe592";
      c.beginPath();
      c.arc(0, 0, 16, 0, 2 * PI);
      c.fill();
      c.restore();
    }
    c.fillStyle = "#ffda79";
    c.textAlign = "center";
    c.font = 'bold 112px "Noto Sans Devanagari",Arial';
    c.fillText("फिर मिलेंगे", 512, 161, 595);
    c.fillStyle = "#fa7330";
    c.font = "bold 23px Arial";
    c.fillText("M  U  M  B  A  I    •    0  2", 512, 212);
    let rand = rng(708);
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = "rgba(12,8,4,0.13)";
      c.fillRect(rand() * 1024, rand() * 256, rand() * 4, rand() * 3);
    }
  });
  plane(
    p,
    new T.MeshStandardMaterial({ map: label, roughness: 0.71 }),
    0,
    1.089,
    1.307,
    0.856,
    0.214,
  );
  round(p, black, 0, 0.561, 1.333, 0.285, 0.206, 0.031, 0.013);
  let reg = tex(512, 320, (c) => {
    c.fillStyle = "#ffb724";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = c.strokeStyle = "#141315";
    c.lineWidth = 7;
    c.strokeRect(9, 9, 494, 302);
    c.textAlign = "center";
    c.font = "bold 126px Arial";
    c.fillText("MH 02", 256, 135);
    c.fillText("FN 7621", 256, 276, 458);
  });
  plane(p, new T.MeshStandardMaterial({ map: reg, roughness: 0.45 }), 0, 0.561, 1.35, 0.262, 0.175);
  box(p, chrome, 0, 0.679, 1.348, 0.109, 0.032, 0.049);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      box(p, i ? orange : yellow, s * 0.646, 0.753 - i * 0.021, 0.634, 0.005, 0.008, 0.944);
    plane(
      p,
      new T.MeshStandardMaterial({ map: reg, roughness: 0.45 }),
      s * 0.648,
      0.611,
      0.364,
      0.241,
      0.149,
    ).rotation.y = (s * PI) / 2;
  }
  // Recessed lamp rim, weatherstrip and two-piece window gasket.
  const bezel=mesh(nose,new T.TorusGeometry(.112,.008,8,48),chrome,0,.716,1.241);
  bezel.scale.y=.81;
  for(const [w,h,r,t,z,m] of [[.732,.274,.072,.011,.006,rubber],[.687,.24,.059,.004,.012,gun]]){
    const path=new T.CatmullRomCurve3(outline(w,h,r).getSpacedPoints(58).slice(0,-1)
      .map(pt=>new V(pt.x,pt.y,z)),true);
    mesh(win,new T.TubeGeometry(path,72,t,7,true),m);
  }
  for(const s of [-1,1]){
    const a=(x,y,z)=>[s*x,y,z];
    // The two tie-downs wrap the rear corner and terminate just
    // above the yellow waist rail. Rivets have a countersunk centre.
    pipe(p,seam,.008,a(.471,.88,1.298),a(.475,1.09,1.305),
      a(.47,1.265,1.296),a(.47,1.55,1.257),a(.47,1.65,1.23));
    for(const x of [.32,.522]){
      const tab=group(p,...a(x,.932,x>.4?1.289:1.301));
      tab.rotation.set(.15,s*(x>.4?.31:0),0);
      round(tab,black,0,0,0,.042,.119,.014,.006);
      for(const i of [-1,1])box(tab,seam,.015*i,0,.009,.003,.10,.003);
      cyl(tab,chrome,0,-.033,.009,.0115,.006,12).rotation.x=PI/2;
      cyl(tab,gun,0,-.033,.0125,.005,.002,10).rotation.x=PI/2;
      box(tab,gun,0,.022,.009,.046,.009,.009);
    }
    pipe(p,gun,.006,a(0,.799,1.329),a(.44,.799,1.329),a(.581,.799,1.293),
      a(.649,.799,1.17),a(.649,.799,.69),a(.649,.799,.187));
    pipe(p,chrome,.011,a(.148,.387,1.323),a(.29,.387,1.323),
      a(.37,.39,1.324),a(.386,.47,1.329),a(.386,.691,1.329),
      a(.368,.743,1.332));
    box(p,paint,...a(.348,.607,1.328),.013,.245,.011);
    for(const y of [.428,.692]){
      cyl(p,chrome,...a(.352,y,1.341),.008,.011,8).rotation.x=PI/2;
    }
    for(const z of [.27,.64,.97]){
      const tab=group(p,...a(.64,1.607,z));
      round(tab,rubber,0,0,0,.039,.103,.042,.009);
      box(tab,gun,s*.021,-.021,0,.006,.015,.047);
      cyl(tab,chrome,s*.022,.006,0,.009,.01,10).rotation.z=PI/2;
    }
    for(let i=0;i<8;i++){
      box(p,gun,...a(.576,.262,-.402+i*.076),.145,.006,.009);
    }
    for(const y of [.491,.631]){
      cyl(p,gun,...a(.112,y,1.352),.0065,.007,6).rotation.x=PI/2;
    }
    for(const dx of [-.043,0,.043]){
      box(p,black,...a(.595+dx,.169,1.213),.009,.09,.009);
    }
  }
  // Seat and manual controls
  box(p, paint, 0, 0.488, -0.109, 0.67, 0.22, 0.382);
  round(p, vinyl, 0, 0.624, -0.135, 0.659, 0.121, 0.455, 0.06);
  round(p, black, 0, 0.878, 0.1, 0.629, 0.469, 0.109, 0.048).rotation.x = 0.101;
  rod(p, gun, [0, 0.428, -0.845], [0, 0.99, -0.72], 0.038);
  // Keep the steering assembly independent of the baked body. The two
  // grasp targets are on the centre lines of these rubber sleeves.
  const bars=group(root,0,0,-.72);
  bars.name="Handlebar";
  round(bars,paint,0,.99,-.008,.243,.136,.156,.059);
  for(const k of [-1,1]){
    rod(bars,chrome,[k*.339,1.014,.11],[0,.99,0],.015);
    rod(bars,rubber,[k*.22,1.017,.092],[k*.349,1.017,.14],.02);
  }
  bake(bars);
  if (!rocketModels) loadRocketModels();
  const buf = new DataView(BIN.seated.buffer),
    cnt = buf.getUint16(0, true),
    ids = buf.getUint16(2, true),
    geo = new T.BufferGeometry(),
    ps = [],
    uv = [],
    nm = [],
    ix = [];
  for (let i = 0; i < cnt; i++) {
    let j = i * 13 + 4;
    ps.push(
      -buf.getInt16(j, true) * 0.000092,
      buf.getInt16(j + 2, true) * 0.000092 - 0.075,
      -buf.getInt16(j + 4, true) * 0.000092 - 0.143,
    );
    uv.push(buf.getUint16(j + 6, true) / 65536, 1 - buf.getUint16(j + 8, true) / 65536);
    nm.push(-buf.getInt8(j + 10) / 127, buf.getInt8(j + 11) / 127, -buf.getInt8(j + 12) / 127);
  }
  for (let i = 0; i < ids; i++) ix.push(buf.getUint16(4 + 13 * cnt + i * 2, true));
  geo.setAttribute("position", new T.Float32BufferAttribute(ps, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(nm, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  auto.driver = geo;
  let shirt = rocketSkin.clone();
  shirt.color.setHex(0xb1a6a1);
  mesh(p, geo, shirt);
}
