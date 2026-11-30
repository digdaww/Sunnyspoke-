import { createToonMat, attachInkOutline, createTrackTexture } from "./textures.js";

// 4 Sirkuit Progresif Non-Oval dengan Pagar Pembatas Bertema & Rintangan
export const TRACKS = [
  {
    id: "forest",
    name: "Whispering Pine Woods",
    difficulty: "EASY",
    diffClass: "easy",
    unlockLevel: 1,
    bossLevel: 10,
    subtitle: "Terbuka Lv. 1 • Boss Lv. 10",
    skyColor: 0xebd7b2,
    fogColor: 0xe5cca0,
    groundColor: 0x5c7c4e,
    fencePostColor: 0x6e4425,
    fenceRailColor: 0x9c663b,
    roadHalfWidth: 10.2,
    // Jalur lebar dengan tikungan landai & S-curve halus
    points: [
      [0, 0],
      [0, -65],
      [42, -110],
      [98, -95],
      [82, -45],
      [126, -12],
      [108, 45],
      [48, 62],
      [-15, 42]
    ]
  },
  {
    id: "beach",
    name: "Sunlit Amber Coast",
    difficulty: "MEDIUM",
    diffClass: "medium",
    unlockLevel: 15,
    bossLevel: 20,
    subtitle: "Terbuka Lv. 15 • Boss Lv. 20",
    skyColor: 0xd9eff7,
    fogColor: 0xd4ecf5,
    groundColor: 0x3b9ab2,
    fencePostColor: 0x7c5233,
    fenceRailColor: 0xd6c299,
    roadHalfWidth: 9.2,
    // Kelokan pantai panjang + tikungan hairpin tajam
    points: [
      [0, 0],
      [0, -75],
      [55, -125],
      [120, -115],
      [78, -68],
      [135, -35],
      [128, 38],
      [62, 22],
      [45, 72],
      [-20, 48]
    ]
  },
  {
    id: "city",
    name: "Windmill Harbour Town",
    difficulty: "HARD",
    diffClass: "hard",
    unlockLevel: 25,
    bossLevel: null,
    subtitle: "Terbuka Lv. 25 • Kota Pelabuhan",
    skyColor: 0xf2d1a8,
    fogColor: 0xeac598,
    groundColor: 0x73706a,
    fencePostColor: 0x374151,
    fenceRailColor: 0x4b5563,
    roadHalfWidth: 8.5,
    // Kombinasi tikungan siku, chicane, dan hairpin kota
    points: [
      [0, 0],
      [0, -68],
      [46, -68],
      [46, -118],
      [112, -118],
      [112, -52],
      [74, -36],
      [124, 15],
      [85, 65],
      [35, 32],
      [15, 72],
      [-24, 42]
    ]
  },
  {
    id: "volcano",
    name: "Cinderforge Caldera",
    difficulty: "EXTREME",
    diffClass: "extreme",
    unlockLevel: 35,
    bossLevel: 35,
    subtitle: "Terbuka Lv. 35 • Boss Lv. 35",
    skyColor: 0x4a3542,
    fogColor: 0x573b47,
    groundColor: 0x2d262b,
    fencePostColor: 0x57534e,
    fenceRailColor: 0xd97706,
    roadHalfWidth: 8.0,
    // Jalur spiral tidak beraturan, hairpin tajam & S-curve cepat
    points: [
      [0, 0],
      [0, -78],
      [58, -132],
      [132, -112],
      [142, -38],
      [88, -68],
      [62, -22],
      [126, 26],
      [96, 86],
      [34, 48],
      [14, 88],
      [-32, 46]
    ]
  }
];

export function buildTrackEnvironment(scene, worldGroup, trackDef) {
  worldGroup.clear();
  scene.background = new THREE.Color(trackDef.skyColor);
  scene.fog = new THREE.FogExp2(trackDef.fogColor, 0.0038);

  const curvePts = trackDef.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, true, "catmullrom", 0.35);
  const halfW = trackDef.roadHalfWidth;

  // Tanah dasar dunia
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    createToonMat(trackDef.groundColor)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(55, -0.35, -20);
  worldGroup.add(ground);

  // Ribbon jalan + Pagar pembatas bertema di kedua sisi
  const samples = 280;
  const positions = [];
  const uvs = [];
  const indices = [];

  const postMat = createToonMat(trackDef.fencePostColor);
  const railMat = createToonMat(trackDef.fenceRailColor);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

    const pL = pt.clone().addScaledVector(right, -halfW);
    const pR = pt.clone().addScaledVector(right, halfW);

    positions.push(pL.x, 0.02, pL.z, pR.x, 0.02, pR.z);
    uvs.push(0, t, 1, t);

    if (i < samples) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }

    // Tiang & palang pagar pembatas bertema
    if (i % 5 === 0) {
      [-halfW - 0.55, halfW + 0.55].forEach((sideOffset) => {
        const fp = pt.clone().addScaledVector(right, sideOffset);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), postMat);
        post.position.set(fp.x, 0.72, fp.z);
        attachInkOutline(post, 1.05);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 3.8), railMat);
        rail.position.set(fp.x, 0.98, fp.z);
        rail.lookAt(fp.x + tan.x, 0.98, fp.z + tan.z);

        worldGroup.add(post, rail);
      });
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshToonMaterial({
      map: createTrackTexture(trackDef.id),
      gradientMap: createToonMat(0xffffff).gradientMap
    })
  );
  worldGroup.add(roadMesh);

  // Garis Start / Finish kotak-kotak hangat
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(halfW * 1.9, 2.2),
    createToonMat(0xfef3c7)
  );
  startLine.rotation.x = -Math.PI / 2;
  startLine.rotation.z = -Math.atan2(startTan.x, startTan.z);
  startLine.position.set(startPt.x, 0.05, startPt.z);
  worldGroup.add(startLine);

  // Rintangan Aktif di Tengah Lintasan (agar balapan tidak monoton)
  const obstacles = [];
  const obsCount = trackDef.id === "forest" ? 6 : trackDef.id === "beach" ? 8 : 10;

  for (let o = 0; o < obsCount; o++) {
    const tObs = (o + 1.35) / (obsCount + 1.2);
    const pt = curve.getPointAt(tObs % 1);
    const tan = curve.getTangentAt(tObs % 1).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const laneOffset = (o % 2 === 0 ? 1 : -1) * (halfW * 0.44);
    const pos = pt.clone().addScaledVector(right, laneOffset);

    let obsMesh;
    if (trackDef.id === "forest") {
      // Batang kayu tumbang melintang sebagian jalur
      obsMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.62, 3.6, 10),
        createToonMat(0x6e4425)
      );
      obsMesh.rotation.z = Math.PI / 2;
      obsMesh.rotation.y = Math.atan2(tan.x, tan.z);
      obsMesh.position.set(pos.x, 0.55, pos.z);
    } else if (trackDef.id === "beach") {
      // Peti kargo pelabuhan
      obsMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.5, 2.1),
        createToonMat(0xb47b44)
      );
      obsMesh.position.set(pos.x, 0.75, pos.z);
    } else if (trackDef.id === "city") {
      // Gerobak barang kota
      obsMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 1.45, 2.8),
        createToonMat(0x9a3412)
      );
      obsMesh.rotation.y = Math.atan2(tan.x, tan.z);
      obsMesh.position.set(pos.x, 0.72, pos.z);
    } else {
      // Formasi kristal panas vulkano
      obsMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.35, 0),
        createToonMat(0x38bdf8)
      );
      obsMesh.position.set(pos.x, 1.15, pos.z);
    }

    attachInkOutline(obsMesh, 1.05);
    worldGroup.add(obsMesh);
    obstacles.push({
      mesh: obsMesh,
      x: pos.x,
      z: pos.z,
      radius: 1.75
    });
  }

  // Dekorasi Lingkungan Sesuai Bioma (Pohon Pinus Berlapis untuk Forest, dll.)
  buildBiomeScenery(worldGroup, curve, halfW, trackDef);

  return { curve, halfW, obstacles };
}

function buildBiomeScenery(worldGroup, curve, halfW, trackDef) {
  const count = 68;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const rad = 22 + ((i * 23) % 78);
    const x = 55 + Math.cos(angle) * rad;
    const z = -20 + Math.sin(angle) * rad;

    // Pastikan tidak masuk ke dalam lintasan berpagar
    let blocked = false;
    for (let s = 0; s < 80; s++) {
      const rp = curve.getPointAt(s / 80);
      if ((rp.x - x) ** 2 + (rp.z - z) ** 2 < (halfW + 4.8) ** 2) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    if (trackDef.id === "forest") {
      // Pohon Pinus Berlapis 3 Tingkat ala Studio Ghibli
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.85, 3.6, 8),
        createToonMat(0x5c3a21)
      );
      trunk.position.y = 1.8;
      tree.add(trunk);

      const pineGreens = [0x365940, 0x436e4f, 0x52825e];
      [
        [3.3, 4.4, 3.8],
        [2.6, 3.8, 6.2],
        [1.8, 3.2, 8.3]
      ].forEach(([r, h, y], tierIdx) => {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(r, h, 9),
          createToonMat(pineGreens[tierIdx])
        );
        cone.position.y = y;
        attachInkOutline(cone, 1.03);
        tree.add(cone);
      });

      const scale = 0.85 + (i % 4) * 0.16;
      tree.scale.setScalar(scale);
      tree.position.set(x, 0, z);
      worldGroup.add(tree);
    } else if (trackDef.id === "beach") {
      // Batu karang pantai & pohon kelapa/pinus pesisir
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.4 + (i % 3) * 0.9, 0),
        createToonMat(0xa89f91)
      );
      rock.position.set(x, 1.1, z);
      attachInkOutline(rock, 1.04);
      worldGroup.add(rock);
    } else if (trackDef.id === "city") {
      // Rumah kota pelabuhan beratap terakota
      const house = new THREE.Group();
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 4.6, 5.0),
        createToonMat(0xf3e8d2)
      );
      wall.position.y = 2.3;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.4, 2.8, 4),
        createToonMat(0xb94a3e)
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 5.9;
      attachInkOutline(wall, 1.03);
      attachInkOutline(roof, 1.03);
      house.add(wall, roof);
      house.position.set(x, 0, z);
      worldGroup.add(house);
    } else {
      // Tebing obsidian & kristal vulkano
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 7.5 + (i % 4) * 2.2, 6),
        createToonMat(0x272226)
      );
      spire.position.set(x, 3.6, z);
      attachInkOutline(spire, 1.04);
      worldGroup.add(spire);
    }
  }
}
