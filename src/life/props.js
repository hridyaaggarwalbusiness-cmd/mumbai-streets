import * as T from "three";
// Shared match clock drives the delivery, follow-through and both fielders.
export const match = (t) => (t % 4.4) / 4.4;
export function equipment(scene, site) {
  const pitch = new T.Group(),
    wood = new T.MeshStandardMaterial({ color: 0xeab675 });
  function piece(group, geometry, material, x, y, z) {
    const obj = new T.Mesh(geometry, material);
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  }
  const bat = new T.Group();
  piece(bat, new T.BoxGeometry(0.108, 0.51, 0.046), wood, 0, -0.36, 0);
  piece(
    bat,
    new T.CylinderGeometry(0.019, 0.019, 0.26, 8),
    new T.MeshStandardMaterial({ color: 0x197379 }),
    0,
    -0.04,
    0,
  );
  const cloth = new T.Mesh(
    new T.BoxGeometry(0.16, 0.19, 0.054),
    new T.MeshStandardMaterial({ color: 0x64c4ca }),
  );
  const ball = piece(
    pitch,
    new T.SphereGeometry(0.052, 12, 8),
    new T.MeshStandardMaterial({ color: 0xdb1c23 }),
    0,
    0,
    0,
  );
  const striker = new T.Mesh(
    new T.CylinderGeometry(0.05, 0.05, 0.023, 12),
    new T.MeshStandardMaterial({ color: 0x228f89 }),
  );
  striker.visible = false;
  scene.add(striker);
  const stumps = new T.CylinderGeometry(0.018, 0.018, 0.66, 7);
  for (const x of [-0.085, 0, 0.085]) piece(pitch, stumps, wood, x, 0.33, 3.08);
  piece(pitch, new T.BoxGeometry(0.214, 0.025, 0.023), wood, 0, 0.665, 3.08);
  scene.add(pitch);
  pitch.visible = false;
  pitch.position.copy(site.world(1280, 700, 2));
  pitch.rotation.y = site.yaw;
  function hold(n, prop) {
    const bone = n.model.b.elbowR;
    if (prop.parent !== bone) bone.add(prop);
    prop.position.set(0, bone.position.y * 0.94 - 0.058, 0.015);
  }
  return (n, t) => {
    if (!n) {
      pitch.visible = striker.visible = false;
      return;
    }
    if (n.action === "carrom" && n.state === "doing" && !striker.visible) {
      striker.visible = true;
      const u = t % 2.6,
        side = t % 5.2 < 2.6 ? 1 : -1;
      const k = 1 - (1 - Math.min(1, Math.max(0, (u - 1.2) * 1.8))) ** 2;
      striker.position.copy(
        site.world(1091 + side * (12 - 24 * k), 1159 + side * (4 - 9 * k), 133),
      );
    }
    if (n.name === "Bhide") {
      hold(n, cloth);
      cloth.visible = !n.talk && n.state === "doing" && n.action === "clean";
    }
    if (n.name === "Tapu") {
      hold(n, bat);
      const u = match(t);
      pitch.visible = bat.visible =
        n.action === "cricket" && !n.talk && n.state === "doing";
      bat.rotation.x = 0.45 - 0.34 * Math.sin(u * 6.28);
      const hit = u > 0.45,
        f = hit ? (u - 0.45) / 0.55 : u / 0.45;
      ball.position.set(
        (hit ? Math.sin(Math.PI * f) * 1.4 : 0) + 0.23,
        0.32 + Math.abs(Math.sin(f * 6.28)) * 0.53 + (hit ? f : 1 - f) * 0.48,
        hit ? 2.05 - f * 4.53 : -2.48 + f * 4.53,
      );
    }
  };
}
