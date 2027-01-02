// Coordinates stay in survey order [x, height, z] up to the Detour boundary.
export const metres = ([x, y, z]) => ({
  x: x * 0.03,
  y: y * 0.03,
  z: z * 0.03,
});
export const raw = ({ x, y, z }) => [x / 0.03, y / 0.03, z / 0.03];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const gada = {
  ids: ["B101", "B102", "B103", "B104"],
  entrance: "gada-door",
  balconies: [0, 1],
  members: ["Jethalal", "Daya", "Champaklal", "Tapu"],
  rooms: {
    living: [1498, 106, 109],
    kitchen: [1255, 106, 108],
    bedroom: [1710, 106, 108],
    study: [1390, 106, 95],
  },
  // Central passage connects the four rooms. The same solids constrain both
  // the player capsule and the offline crowd bake.
  solids: [
    [1180, 30, 1800, 35],
    [1180, 170, 1480, 175],
    [1516, 170, 1800, 175],
    [1180, 30, 1185, 175],
    [1795, 30, 1800, 175],
    ...[1320, 1450, 1610].flatMap((x) => [
      [x, 35, x + 4, 82],
      [x, 130, x + 4, 170],
    ]),
    [1190, 40, 1300, 64],
    [1338, 40, 1410, 63],
    [1470, 42, 1585, 70],
    [1680, 38, 1760, 92],
    [1618, 147, 1720, 169],
  ],
};
export function insideHome(x, z, r = 0) {
  return (
    x >= 1180 + r &&
    x <= 1800 - r &&
    z >= 30 + r &&
    z <= 175 - r &&
    !gada.solids.some(
      ([l, t, u, v]) => x + r > l && x - r < u && z + r > t && z - r < v,
    )
  );
}
const flat = (id, entrance, balconies, ...members) => ({
  ids: [id],
  entrance,
  balconies,
  members,
});
export const homes = [
  flat("A101", "a", [9], "Bhide", "Madhavi", "Sonu"),
  flat("A102", "a", [11], "Sodhi", "Roshan", "Gogi"),
  flat("A002", "hathi", [], "Hathi", "Komal", "Goli"),
  flat("B001", "mehta", [], "Taarak", "Anjali"),
  gada,
  flat("C101", "c", [5], "Iyer", "Babita"),
  flat("C201", "c", [7], "Popatlal"),
  flat("Store", "shop", [], "Abdul"),
  flat("Visitor", "arch", [], "Pinku"),
  flat("C102", "c", [6], "Farah"),
  flat("C202", "c", [8], "Vivek"),
  flat("D101", "d", [13], "Lata"),
  flat("D102", "d", [14], "Dev"),
  flat("D201", "d", [15], "Renu"),
  flat("D202", "d", [16], "Salim"),
  flat("A201", "a", [10], "Nisha"),
  flat("A202", "a", [12], "Ravi"),
  flat("B201", "b", [2], "Mira"),
  flat("B202", "b", [3], "Vinod"),
];
export const byFlat = new Map(homes.flatMap((h) => h.ids.map((id) => [id, h])));
export const family = new Map(
  homes.flatMap((h) => h.members.map((id) => [id, h])),
);
export function places(layout) {
  const points = {
    ...layout.anchors,
    mehta: [1305, 5, 344],
    ...gada.rooms,
    store: [493, 8, 1541],
    customer: [412, 1, 1525],
    soda: [352, 1, 1478],
    work: [342, 1, 1660],
    pitch: [1280, 1, 700],
    inspect: [715, 1, 937],
    clean: [1985, 1, 541],
    walk: [58, 1, 479],
    prayer: [-57, 14, 343],
    meeting: [887, 1, 818],
    board: [1091, 106, 1159],
    carrom: [1131, 106, 1160],
    porch: [1498, 106, 218],
  };
  layout.balconies.forEach((b, i) => (points["bay" + i] = b.stand));
  return points;
}
