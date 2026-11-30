// Generator Tekstur Prosedural Cat Air / Gouache & Toon Gradient 3-Nada (Gaya Ghibli Cozy)
export function createToonGradient() {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  // Bayangan lembut hangat -> warna tengah -> highlight lembut
  ctx.fillStyle = "#968c82";
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = "#ded8cf";
  ctx.fillRect(1, 0, 2, 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(3, 0, 1, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

export const sharedToonGradient = createToonGradient();

export function createToonMat(hex, extra = {}) {
  return new THREE.MeshToonMaterial({
    color: hex,
    gradientMap: sharedToonGradient,
    ...extra
  });
}

// Garis tepi tipis (ink outline) agar objek 3D terasa seperti ilustrasi 2D
export function attachInkOutline(mesh, scale = 1.045, color = 0x2b1d12) {
  if (!mesh.geometry) return;
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide
  });
  const outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  outlineMesh.scale.setScalar(scale);
  mesh.add(outlineMesh);
}

// Tekstur jalan tanah hutan pinus (sapuan kuas hangat, bukan bintik kasar)
export function createTrackTexture(themeId) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");

  if (themeId === "forest") {
    g.fillStyle = "#a87e53";
    g.fillRect(0, 0, 256, 256);
    // Pinggiran lumut & rumput lembut
    g.fillStyle = "#5c7a4e";
    g.fillRect(0, 0, 24, 256);
    g.fillRect(232, 0, 24, 256);
    // Jejak roda & sapuan cat air
    g.fillStyle = "rgba(255, 243, 214, 0.14)";
    for (let i = 0; i < 16; i++) {
      g.fillRect(45 + ((i * 41) % 150), (i * 31) % 240, 24, 7);
    }
    g.fillStyle = "rgba(82, 54, 30, 0.16)";
    g.fillRect(72, 0, 14, 256);
    g.fillRect(170, 0, 14, 256);
  } else if (themeId === "beach") {
    // Pasir pantai keemasan & papan dermaga
    g.fillStyle = "#e2be7d";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#c99e57";
    g.fillRect(0, 0, 22, 256);
    g.fillRect(234, 0, 22, 256);
    // Garis gelombang pasir lembut
    g.fillStyle = "rgba(255, 251, 235, 0.22)";
    for (let y = 0; y < 256; y += 32) {
      g.fillRect(36, y, 184, 5);
    }
  } else if (themeId === "city") {
    // Batu cobblestone kota pelabuhan
    g.fillStyle = "#948d84";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#6c7a58";
    g.fillRect(0, 0, 20, 256);
    g.fillRect(236, 0, 20, 256);
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 8; col++) {
        const offset = (row % 2) * 14;
        g.fillStyle = (row + col) % 2 === 0 ? "#a8a196" : "#827b73";
        g.fillRect(26 + col * 26 + (offset % 14), row * 16 + 2, 22, 12);
      }
    }
  } else {
    // Volcano: batu basal gelap dengan urat bara hangat redup
    g.fillStyle = "#474247";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#b45309";
    g.fillRect(0, 0, 18, 256);
    g.fillRect(238, 0, 18, 256);
    g.fillStyle = "rgba(245, 158, 11, 0.16)";
    for (let i = 0; i < 12; i++) {
      g.fillRect(34 + ((i * 53) % 175), (i * 43) % 240, 28, 4);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 44);
  return tex;
}

// Tekstur kayu panggung turntable
export function createWoodStageTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#8c5832";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? "rgba(62, 36, 18, 0.25)" : "rgba(214, 168, 116, 0.16)";
    g.fillRect(0, i * 32, 256, 30);
    g.fillStyle = "#4a2c16";
    g.fillRect(0, i * 32 + 30, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
