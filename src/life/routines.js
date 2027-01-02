import { family, gada } from "./places.js";
export const sena = ["Tapu", "Sonu", "Goli", "Gogi", "Pinku"];
// Identity, favourite activity, walking pace, first line, optional work shift.
const profiles = [
  [
    "Bhide",
    "clean",
    1.26,
    "Arjun, gate ke saamne parking mana hai. Sakharam ko bhi maine side mein lagaya hai!",
  ],
  [
    "Abdul",
    "store",
    1.19,
    "Arjun bhai, nimbu soda? Aaj masala thoda teekha hai.",
  ],
  [
    "Tapu",
    "pitch",
    1.54,
    "Arjun bhaiya, umpire banoge? Papa ko LBW samjhana hai!",
  ],
  [
    "Sonu",
    "walk",
    1.36,
    "Maine score likha hai. Tapu ki team ko abhi chhe run chahiye.",
  ],
  [
    "Goli",
    "customer",
    1.14,
    "Ek samosa mere liye rakhna. Fielding se bahut bhook lagti hai!",
  ],
  [
    "Gogi",
    "pitch",
    1.61,
    "Bhaiya, chhat tak chhakka maarun toh kitne run milenge?",
  ],
  ["Pinku", "carrom", 1.39, "Sab aa gaye? Main ball leke aaya hoon."],
  [
    "Jethalal",
    "soda",
    1.09,
    "Arjun bhai, dukaan mein aaj teen TV bike aur ghar ka remote kho gaya!",
    10,
    18,
  ],
  [
    "Daya",
    "prayer",
    1.31,
    "Arre Arjun bhai, garba ki practice aaj se shuru karein?",
  ],
  [
    "Champaklal",
    "prayer",
    0.84,
    "Beta, jaldi pahunchne se zaroori hai salaamat pahunchna.",
  ],
  [
    "Madhavi",
    "customer",
    1.22,
    "Achaar ke dabbe taiyaar hain. Papad bhi chahiye?",
  ],
  [
    "Sodhi",
    "soda",
    1.48,
    "Oye Arjun, auto ki awaaz badal gayi. Garage le aana!",
    9,
    17,
  ],
  [
    "Roshan",
    "walk",
    1.24,
    "Gogi ko dekha? Bolna, andhera hone se pehle ghar aa jaaye.",
  ],
  [
    "Hathi",
    "walk",
    0.94,
    "Arjun ji, thoda paidal bhi chaliye. Chaliye, saath chalte hain!",
    9,
    15,
  ],
  [
    "Komal",
    "customer",
    1.03,
    "Goli ka tiffin dekha? Khaali dabba bhi wapas nahi aaya.",
  ],
  [
    "Taarak",
    "carrom",
    1.31,
    "Dost ki mushkil suljhaun ya apni kavita poori karun?",
    9,
    17,
  ],
  [
    "Anjali",
    "walk",
    1.38,
    "Arjun, karele ka juice piyoge? Taarak toh bhaag gaye!",
  ],
  [
    "Iyer",
    "carrom",
    1.23,
    "Science mein bhi traffic jaisa hai. Timing sahi honi chahiye.",
    8,
    17,
  ],
  ["Babita", "walk", 1.34, "Hi Arjun! Garden ke naye phool dekhe?"],
  [
    "Popatlal",
    "soda",
    1.46,
    "Koi rishta ho toh batana. Shaadi ka column bhi main hi likhta hoon!",
    11,
    16,
  ],
  ["Farah", "prayer", 1.25, "Chai chadha di hai. Adrak chalegi?"],
  ["Vivek", "carrom", 1.43, "Aaj queen meri hogi!", 9, 18],
  ["Lata", "walk", 0.98, "Gulmohar mein phir se phool aa gaye."],
  ["Dev", "soda", 1.22, "Naya tyre lagaya? Grip kaisi hai?", 8, 16],
  ["Renu", "customer", 1.3, "Doodh ke do packet milenge kya?"],
  ["Salim", "meeting", 1.17, "Kal paani kitne baje aayega?"],
  ["Nisha", "prayer", 1.15, "Shaam ki aarti mein aaoge?"],
  ["Ravi", "carrom", 1.41, "Chalo doubles khelte hain.", 10, 19],
  ["Mira", "walk", 1.27, "Shaam ki hawa ki baat hi alag hai."],
  ["Vinod", "inspect", 1.05, "Aaj ki meeting ka agenda padha?"],
];
export const cast = profiles.map(
  ([name, favourite, pace, line, start, end], i) => ({
    name,
    favourite,
    pace,
    line,
    start,
    end,
    i,
    home: family.get(name),
    kid: sena.includes(name),
  }),
);
export const occasions = [
  [
    "meeting",
    "meeting",
    ["Bhide", "Madhavi", "Taarak", "Salim"],
    [
      "Maintenance ki receipt kiske paas hai?",
      "Secretary saheb, aapki jeb mein hai!",
    ],
  ],
  [
    "argument",
    "inspect",
    ["Bhide", "Tapu", "Sonu"],
    ["Khidki ka kaanch kisne toda?", "Uncle, ball toh abhi mere bag mein hai!"],
  ],
  [
    "garba",
    "meeting",
    ["Daya", "Roshan", "Babita", "Komal"],
    ["Bas do taali, phir ghoomo!", "Arre, pehle music toh lagao!"],
  ],
  [
    "mixup",
    "soda",
    ["Popatlal", "Abdul", "Taarak"],
    ["Mere liye koi phone aaya tha?", "Haan, recharge ka offer tha!"],
  ],
  [
    "prank",
    "pitch",
    sena,
    [
      "Notice board pe likhein, aaj homework band?",
      "Sirf ek minute ke liye, phir hata denge.",
    ],
  ],
  [
    "carrom",
    "carrom",
    ["Taarak", "Iyer"],
    ["Queen gayi!", "Cover kaun karega?"],
  ],
];
export function event(previous, random = Math.random) {
  const options = occasions.filter(([id]) => id !== previous);
  const [id, place, group, lines] =
    options[Math.floor(random() * options.length)];
  return { id, place, group, lines };
}
export function routine(n, hour, occasion, random = Math.random) {
  const { name, home, i, kid, start, end, favourite } = n;
  const balcony = home.balconies.length
    ? "bay" + home.balconies[i % home.balconies.length]
    : home.entrance;
  const room =
    home === gada
      ? Object.keys(gada.rooms)[home.members.indexOf(name)]
      : home.entrance;
  const task = (action, place = action, slot = 0) => ({ action, place, slot });
  if (name === "Abdul") return task("store");
  if ((hour < 6 || hour >= 22) && ["Salim", "Dev"].includes(name))
    return task("watch", "soda", i % 2);
  if (hour < 6 || hour >= 22)
    return task("home", name === "Pinku" ? "work" : room);
  if (hour < 8.5)
    return hour < 7.25 + (i % 4) * 0.18 && home.balconies.length
      ? task("balcony", balcony)
      : task(i % 2 ? "prayer" : "walk");
  if ((kid && hour < 14) || (start && hour >= start && hour < end))
    return task("work");
  if (occasion?.group.includes(name))
    return task(occasion.id, occasion.place, occasion.group.indexOf(name));
  if (kid && hour >= 15 && hour < 19)
    return task("cricket", "pitch", sena.indexOf(name));
  if (hour >= 20.75 + (i % 3) * 0.25)
    return task("home", name === "Pinku" ? "work" : room);
  if (name === "Bhide") return task(n.action === "clean" ? "inspect" : "clean");
  const choices = [
    [favourite, 3.2],
    ["walk", 1.8],
    ["soda", hour >= 17 ? 3.2 : 0.2],
    ["customer", hour < 17 ? 2.4 : 0.7],
    ["carrom", 1.1],
    ["balcony", home.balconies.length ? 1.3 : 0],
    ["home", 1.4],
    ["prayer", hour >= 18 ? 1.7 : 0.4],
  ];
  let best = -1,
    action;
  for (const [key, base] of choices) {
    if (!base) continue;
    const score =
      base * (0.28 + random()) +
      (n.friendPlace === key ? 0.7 : 0) -
      (n.action === key ? 3 : 0);
    if (score > best) {
      best = score;
      action = key;
    }
  }
  return task(
    action,
    action === "balcony" ? balcony : action === "home" ? room : action,
  );
}
export function destination(n, task, points) {
  const [x, y, z] = points[task.place],
    j = task.slot;
  if (task.action === "cricket") {
    const [dx, dz] = [
      [0, 90],
      [0, -90],
      [118, 13],
      [-111, -20],
      [68, 105],
    ][j];
    return [x + dx, y, z + dz];
  }
  if (["store", "work", "clean", "home", "balcony"].includes(task.action))
    return [x, y, z];
  if (task.place === "carrom") return j ? [1127, y, 1183] : [1131, y, 1148];
  if (task.place === "soda") {
    const spots = [
      [304, 1470],
      [330, 1445],
      [361, 1465],
      [384, 1500],
      [318, 1513],
      [298, 1544],
      [372, 1550],
      [340, 1575],
    ];
    const [u, v] = spots[n.i % spots.length];
    return [u, y, v];
  }
  const radius =
    task.place === "prayer"
      ? 14
      : task.place === "customer"
        ? 16
        : task.place === "walk"
          ? 70
          : 50;
  const angle = j ? j * 1.96 : n.i * 2.4;
  return [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)];
}
