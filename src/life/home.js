import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { gada } from "./places.js";
export function furnish(scene, site) {
  const group = new T.Group();
  group.name = "Gada family • B101–B104";
  group.visible = false;
  group.position.copy(site.world(0, 0, 106));
  group.rotation.y = site.yaw;
  group.scale.setScalar(0.03);
  const cube = new T.BoxGeometry(),
    batch = [];
  function block(l, t, r, b, y, h, color) {
    batch.push({
      x: (l + r) / 2,
      y: y + h / 2,
      z: (t + b) / 2,
      w: r - l,
      h,
      d: b - t,
      color,
    });
  }
  const cotton = new T.MeshStandardMaterial({ roughness: 0.92 });
  function cushion(x, y, z, w, h, d, color, angle = 0) {
    const m = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 1.9),
      cotton.clone(),
    );
    m.material.color.setHex(color);
    m.position.set(x, y, z);
    m.rotation.z = angle;
    group.add(m);
  }
  block(1180, 30, 1800, 175, -3, 3, 0xe3c391);
  block(1180, 30, 1800, 175, 91, 3, 0xffebcb);
  for (const [i, [l, t, r, b]] of gada.solids.entries()) {
    if (i < 11) {
      block(l, t, r, b, 0, 91, i < 5 ? 0xffdeb7 : 0xe7a278);
      block(l - 0.4, t - 0.4, r + 0.4, b + 0.4, 0, 5, 0x733722);
    } else {
      const bed = i === 14,
        sofa = i === 13;
      block(l, t, r, b, 0, bed || sofa ? 11 : 25, 0x683923);
      block(
        l - 1,
        t - 1,
        r + 1,
        b + 1,
        bed || sofa ? 11 : 25,
        5,
        bed ? 0x187878 : sofa ? 0xb13b41 : 0xc58b57,
      );
      if (bed || sofa) {
        block(l, t, r, t + 6, 12, sofa ? 23 : 10, sofa ? 0xb13b41 : 0xfde6b6);
        if (sofa) {
          for (let j = 0; j < 3; j++) {
            cushion(1493 + j * 34, 16, 59, 33.5, 5, 23, 0xb9374e);
            cushion(1493 + j * 34, 26, 48, 33.5, 19, 7, 0x923340);
          }
          for (const side of [-1, 1]) {
            cushion(1527 + side * 54, 18, 56, 8, 16, 29, 0x983041);
            cushion(1527 + side * 40, 25, 55, 13, 14, 6, 0xf7ac44, side * 0.36);
          }
        } else
          for (let j of [l + 19, r - 19])
            cushion(j, 19, t + 13, 26, 6, 14, 0xffe5bc);
      }
    }
  }
  block(1480, 169, 1516, 174, 0, 75, 0x733e25);
  for (let x of [1260, 1380, 1525, 1710]) {
    block(x - 17, 35, x + 17, 37, 42, 28, 0x703829);
    block(x - 15, 37, x + 15, 38, 44, 24, 0x42908e);
    // A framed, hand-built arch motif over each room's focal point.
    for (let i = -12; i <= 12; i++) {
      const top = 47 + Math.sqrt(144 - i * i);
      block(x + i - 0.5, 38, x + i + 0.5, 39, 45, top - 42, 0xf2ba55);
      if (Math.abs(i) < 9)
        block(x + i - 0.5, 39, x + i + 0.5, 39.2, 45, top - 46, 0xe17343);
    }
    block(x - 33, 80, x + 33, 132, 0.01, 0.32, 0x813741);
    block(x - 30, 83, x + 30, 129, 0.34, 0.3, 0xdf965c);
    for (let z of [87, 123])
      block(x - 29, z, x + 29, z + 1, 0.65, 0.1, 0xfce6bb);
    block(x - 14, 88, x + 14, 102, 88, 2, 0xfff2cc);
  }
  // Cupboards, handles, shelves, steel dabbas and Tapu’s school books.
  for (let x = 1192; x < 1296; x += 18) {
    block(x, 64, x + 16, 65, 3, 20, 0x1d766c);
    block(x + 7, 65, x + 12, 66, 19, 1, 0xebb556);
    block(x, 36, x + 16, 47, 62, 19, 0xaf6544);
    block(x + 12, 47, x + 13, 48, 65, 6, 0xf9d48e);
  }
  for (let j = 0; j < 5; j++) {
    const x = 1196 + 9 * j;
    block(x, 44, x + 7, 51, 30, 7 + (j % 3), 0xb6c1c0);
    block(x - 0.5, 44, x + 7.5, 52, 37 + (j % 3), 1.3, 0x88313c);
  }
  for (let j = 0; j < 12; j++) {
    let x = 1342 + j * 3;
    block(
      x,
      43,
      x + 2.8,
      52,
      30,
      9 + ((j * 7) % 6),
      [0x933346, 0x296574, 0xd59645][j % 3],
    );
    block(x, 52, x + 2.8, 52.3, 32, 1, 0xf4dab8);
  }
  for (let x of [1320, 1450, 1610]) {
    block(x - 1, 82, x + 5, 84, 0, 73, 0x78402c);
    block(x - 1, 128, x + 5, 130, 0, 73, 0x78402c);
    block(x - 1, 82, x + 5, 130, 73, 18, 0x8e533a);
  }
  for (let x = 1187; x < 1795; x += 37)
    block(x, 35, x + 0.27, 170, 0.002, 0.03, 0x985f4c);
  for (let z = 39; z < 170; z += 37)
    block(1185, z, 1795, z + 0.27, 0.002, 0.03, 0x985f4c);
  for (let x of [1468, 1586]) {
    block(x - 3, 36, x + 3, 41, 0, 82, 0x88462d);
    for (let i = 0; i < 11; i++)
      block(x - 2, 41, x + 2, 42, 6 + i * 7, 3, 0xeeb35e);
  }
  const furniture = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ roughness: 0.8 }),
    batch.length,
  );
  batch.forEach(({ x, y, z, w, h, d, color }, i) => {
    furniture.setMatrixAt(
      i,
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    );
    furniture.setColorAt(i, new T.Color(color));
  });
  furniture.receiveShadow = true;
  group.add(furniture);
  scene.add(group);
  return group;
}
