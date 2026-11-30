import { createToonMat, attachInkOutline } from "./textures.js";

// 8 Karakter Berbadan Penuh & Kart Unik
export const CHARACTERS = [
  {
    id: "pippin",
    name: "Pippin",
    kartName: "Kart Kayu Lentera",
    emoji: "🐿️",
    category: "standard",
    unlockType: "free",
    price: 0,
    unlockText: "Gratis • Seimbang",
    furColor: 0xc26d38,
    outfitColor: 0x4d7c4f,
    scarfColor: 0xb94a3e,
    kartColor: 0x8c552c,
    kartStyle: "wood_lantern",
    speed: 1.00,
    accel: 1.02,
    drift: 1.04
  },
  {
    id: "kiko",
    name: "Kiko",
    kartName: "Aero-Glider Sayap",
    emoji: "🦉",
    category: "standard",
    unlockType: "coin",
    price: 300,
    unlockText: "300 Koin • Akselerasi Cepat",
    furColor: 0xd6c7b2,
    outfitColor: 0x5c4a38,
    scarfColor: 0xd97706,
    kartColor: 0x6b8e6b,
    kartStyle: "aero_wing",
    speed: 0.99,
    accel: 1.11,
    drift: 1.07
  },
  {
    id: "toby",
    name: "Toby",
    kartName: "River Skiff Perahu",
    emoji: "🦦",
    category: "standard",
    unlockType: "coin",
    price: 650,
    unlockText: "650 Koin • Spesialis Drift",
    furColor: 0x7c5338,
    outfitColor: 0x3b6e8c,
    scarfColor: 0xfde68a,
    kartColor: 0xa46b3e,
    kartStyle: "river_boat",
    speed: 1.02,
    accel: 1.01,
    drift: 1.15
  },
  {
    id: "rocco",
    name: "Rocco",
    kartName: "Iron Forge Buggy",
    emoji: "🦡",
    category: "standard",
    unlockType: "coin",
    price: 1100,
    unlockText: "1.100 Koin • Kecepatan Tinggi",
    furColor: 0x57534e,
    outfitColor: 0x78350f,
    scarfColor: 0xd97706,
    kartColor: 0x4b5563,
    kartStyle: "iron_buggy",
    speed: 1.06,
    accel: 0.97,
    drift: 0.98
  },
  {
    id: "elder",
    name: "Elder Bark",
    kartName: "Kart Akar Kristal",
    emoji: "🌳",
    category: "boss",
    unlockType: "boss10",
    price: 0,
    unlockText: "Kalahkan Boss Lv. 10",
    furColor: 0x5c432c,
    outfitColor: 0x3f6212,
    scarfColor: 0x84cc16,
    kartColor: 0x4d3621,
    kartStyle: "root_crystal",
    speed: 1.07,
    accel: 1.05,
    drift: 1.06
  },
  {
    id: "coral",
    name: "Capt. Coral",
    kartName: "Karavel Pelaut Mini",
    emoji: "🦀",
    category: "boss",
    unlockType: "boss20",
    price: 0,
    unlockText: "Kalahkan Boss Lv. 20",
    furColor: 0xc2412d,
    outfitColor: 0x1e3a5f,
    scarfColor: 0xfbbf24,
    kartColor: 0x854d27,
    kartStyle: "ship_caravel",
    speed: 1.09,
    accel: 1.06,
    drift: 1.05
  },
  {
    id: "ignis",
    name: "Ignis Rex",
    kartName: "Tungku Uap Vulkano",
    emoji: "🐲",
    category: "boss",
    unlockType: "boss35",
    price: 0,
    unlockText: "Kalahkan Boss Lv. 35",
    furColor: 0x3f3a42,
    outfitColor: 0x7f1d1d,
    scarfColor: 0xf97316,
    kartColor: 0x292524,
    kartStyle: "steam_forge",
    speed: 1.12,
    accel: 1.08,
    drift: 1.04
  },
  {
    id: "aurelia",
    name: "Aurelia",
    kartName: "Kereta Porselen Emas",
    emoji: "🦊",
    category: "event",
    unlockType: "event",
    price: 0,
    unlockText: "Event Musiman / Paket Spesial",
    furColor: 0xe59a54,
    outfitColor: 0xfef3c7,
    scarfColor: 0xd97706,
    kartColor: 0xfaf5e8,
    kartStyle: "porcelain_gold",
    speed: 1.10,
    accel: 1.09,
    drift: 1.10
  }
];

// Builder Model 3D Lengkap: Rangka Kart Unik + Badan Karakter + Syal + Tangan di Setir
export function buildFullRacerMesh(char) {
  const root = new THREE.Group();

  const kartMat = createToonMat(char.kartColor);
  const trimMat = createToonMat(0xd97706);
  const darkMetal = createToonMat(0x292524);

  // 1. RANGKA KART (Berbeda bentuk sesuai gaya karakter)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 2.75), kartMat);
  chassis.position.set(0, 0.56, 0);
  attachInkOutline(chassis, 1.04);
  root.add(chassis);

  // Moncong depan & variasi desain kart
  if (char.kartStyle === "wood_lantern") {
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.45, 0.75), kartMat);
    nose.position.set(0, 0.58, 1.55);
    attachInkOutline(nose, 1.04);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 8), createToonMat(0xfde047));
    lantern.position.set(0.55, 0.92, 1.65);
    root.add(nose, lantern);
  } else if (char.kartStyle === "aero_wing") {
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.7), trimMat);
    wingL.position.set(-1.15, 0.65, -0.2);
    wingL.rotation.z = 0.14;
    const wingR = wingL.clone();
    wingR.position.x = 1.15;
    wingR.rotation.z = -0.14;
    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.6), trimMat);
    tailFin.position.set(0, 1.05, -1.25);
    root.add(wingL, wingR, tailFin);
  } else if (char.kartStyle === "river_boat") {
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.2, 6), kartMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(0, 0.62, 1.85);
    attachInkOutline(bow, 1.04);
    root.add(bow);
  } else if (char.kartStyle === "iron_buggy") {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.32, 0.35), trimMat);
    bumper.position.set(0, 0.55, 1.55);
    const rollBar = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 14, Math.PI), darkMetal);
    rollBar.position.set(0, 1.15, -0.55);
    root.add(bumper, rollBar);
  } else if (char.kartStyle === "root_crystal") {
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), createToonMat(0x4ade80));
    crystal.position.set(0, 0.95, 1.48);
    attachInkOutline(crystal, 1.06);
    root.add(crystal);
  } else if (char.kartStyle === "ship_caravel") {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 8), kartMat);
    mast.position.set(0.68, 1.25, -0.8);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.65), createToonMat(0xfef3c7));
    sail.position.set(0.68, 1.45, -0.8);
    root.add(mast, sail);
  } else if (char.kartStyle === "steam_forge") {
    [-0.55, 0.55].forEach((px) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8), trimMat);
      pipe.position.set(px, 1.08, -1.25);
      pipe.rotation.x = -0.28;
      root.add(pipe);
    });
  } else if (char.kartStyle === "porcelain_gold") {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.16, 2.86), trimMat);
    trim.position.set(0, 0.78, 0);
    root.add(trim);
  }

  // Jok & Setir
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.24), darkMetal);
  seatBack.position.set(0, 1.02, -0.62);
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 8), darkMetal);
  steerCol.position.set(0, 0.98, 0.62);
  steerCol.rotation.x = -0.55;
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 8, 14), darkMetal);
  steerWheel.position.set(0, 1.22, 0.45);
  steerWheel.rotation.x = 0.5;
  root.add(seatBack, steerCol, steerWheel);

  // 2. BADAN KARAKTER LENGKAP (Torso, Baju, Syal, Lengan, Kepala, Aksesori)
  const driver = new THREE.Group();
  const furMat = createToonMat(char.furColor);
  const outfitMat = createToonMat(char.outfitColor);
  const scarfMat = createToonMat(char.scarfColor);

  // Torso berpakaian
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.78, 12), outfitMat);
  torso.position.set(0, 1.16, -0.18);
  attachInkOutline(torso, 1.05);
  driver.add(torso);

  // Syal / kerah melingkar
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.11, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 1.54, -0.18);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.58), scarfMat);
  scarfTail.position.set(0.24, 1.48, -0.55);
  scarfTail.rotation.y = -0.25;
  driver.add(scarf, scarfTail);

  // Dua lengan memegang setir
  [-0.44, 0.44].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 8), furMat);
    arm.position.set(ax * 0.85, 1.26, 0.15);
    arm.rotation.x = Math.PI / 2.4;
    arm.rotation.z = ax > 0 ? 0.25 : -0.25;
    driver.add(arm);
  });

  // Kepala karakter
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), furMat);
  head.position.set(0, 1.98, -0.14);
  attachInkOutline(head, 1.05);
  driver.add(head);

  // Mata ekspresif
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  [-0.2, 0.2].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
    eye.position.set(ex, 2.02, 0.34);
    driver.add(eye);
  });

  // Telinga / Topi / Tanduk unik per karakter
  if (char.id === "pippin" || char.id === "aurelia") {
    [-0.28, 0.28].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 8), furMat);
      ear.position.set(ex, 2.55, -0.14);
      ear.rotation.z = ex > 0 ? -0.2 : 0.2;
      driver.add(ear);
    });
    const leafHat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.25, 10), outfitMat);
    leafHat.position.set(0, 2.52, -0.08);
    driver.add(leafHat);
  } else if (char.id === "kiko") {
    // Kacamata aviator kuningan
    [-0.2, 0.2].forEach((gx) => {
      const goggle = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 12), trimMat);
      goggle.position.set(gx, 2.03, 0.37);
      driver.add(goggle);
    });
  } else if (char.id === "toby" || char.id === "coral") {
    // Topi kapten / pelaut
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.28, 12), outfitMat);
    hat.position.set(0, 2.54, -0.12);
    driver.add(hat);
  } else if (char.id === "ignis") {
    // Tanduk naga melengkung
    [-0.28, 0.28].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 8), trimMat);
      horn.position.set(hx, 2.58, -0.22);
      horn.rotation.x = -0.35;
      driver.add(horn);
    });
  } else if (char.id === "elder") {
    // Mahkota dedaunan
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), scarfMat);
    crown.position.set(0, 2.52, -0.14);
    driver.add(crown);
  }

  root.add(driver);

  // 3. EMPAT RODA KART
  const wheels = [];
  const wheelRadius = char.kartStyle === "iron_buggy" ? 0.52 : 0.44;
  const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.36, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = createToonMat(0x27272a);

  [
    [-1.02, wheelRadius, 0.92],
    [1.02, wheelRadius, 0.92],
    [-1.05, wheelRadius, -0.92],
    [1.05, wheelRadius, -0.92]
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    attachInkOutline(w, 1.06);
    root.add(w);
    wheels.push(w);
  });

  root.userData.wheels = wheels;
  root.userData.scarfTail = scarfTail;
  return root;
}
