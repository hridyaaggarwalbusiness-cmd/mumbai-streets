import * as T from "three";
import { gada } from "./places.js";
export function furnish(scene, site) {
  const group = new T.Group();
  group.name = "Gada family • B101–B104";
  group.visible = false;
  group.position.copy(site.world(0, 0, 106));
  group.rotation.y = site.yaw;
  group.scale.setScalar(0.03);
  const cube = new T.BoxGeometry(),
    paints = new Map();
  function block(l, t, r, b, y, h, color) {
    if (!paints.has(color))
      paints.set(color, new T.MeshStandardMaterial({ color, roughness: 0.76 }));
    const m = new T.Mesh(cube, paints.get(color));
    m.scale.set(r - l, h, b - t);
    m.position.set((l + r) / 2, y + h / 2, (t + b) / 2);
    m.receiveShadow = true;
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
        for (let j of [l + 6, r - 25])
          block(j, t + 6, j + 19, t + 13, 16, sofa ? 13 : 5, 0xffc667);
      }
    }
  }
  block(1480, 169, 1516, 174, 0, 75, 0x733e25);
  for (let x of [1260, 1380, 1525, 1710]) {
    block(x - 17, 35, x + 17, 37, 42, 28, 0x703829);
    block(x - 15, 37, x + 15, 38, 44, 24, 0x42908e);
    block(x - 9, 38, x + 9, 39, 48, 16, 0xf5ce6a);
    block(x - 33, 80, x + 33, 132, 0.01, 0.32, 0x813741);
    block(x - 30, 83, x + 30, 129, 0.34, 0.3, 0xdf965c);
    for (let z of [87, 123])
      block(x - 29, z, x + 29, z + 1, 0.65, 0.1, 0xfce6bb);
    block(x - 14, 88, x + 14, 102, 88, 2, 0xfff2cc);
  }
  scene.add(group);
  return group;
}
