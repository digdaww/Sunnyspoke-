import { createWoodStageTexture, createToonMat, attachInkOutline } from "./textures.js";
import { HybridAudioEngine } from "./audio.js";
import { CHARACTERS, buildFullRacerMesh } from "./characters.js";
import { TRACKS, buildTrackEnvironment } from "./tracks.js";
import {
  loadProgress,
  saveProgress,
  getExpTarget,
  formatRankLabel,
  processRankMatch
} from "./rank.js";

const audio = new HybridAudioEngine();
let saveData = loadProgress();

// ==================== SETUP THREE.JS ====================
const canvas = document.getElementById("game-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 820;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 480);

// Pencahayaan hangat ala Studio Ghibli
const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x5c7c4e, 1.18);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffedd5, 1.05);
sunLight.position.set(60, 95, 50);
scene.add(sunLight);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

// ==================== PANGGUNG KAYU 3D TURNTABLE DI LOBBY ====================
const stageGroup = new THREE.Group();
scene.add(stageGroup);

const stagePedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(2.9, 3.25, 0.55, 24),
  new THREE.MeshToonMaterial({ map: createWoodStageTexture() })
);
attachInkOutline(stagePedestal, 1.03);
stageGroup.add(stagePedestal);

let stageShowcaseMesh = null;
let stageYaw = 0.45;
let isDraggingStage = false;
let lastDragX = 0;

function refreshShowcaseCharacter() {
  if (stageShowcaseMesh) {
    stageGroup.remove(stageShowcaseMesh);
  }
  const char = CHARACTERS.find((c) => c.id === saveData.selectedChar) || CHARACTERS[0];
  stageShowcaseMesh = buildFullRacerMesh(char);
  stageShowcaseMesh.position.y = 0.28;
  stageGroup.add(stageShowcaseMesh);

  document.getElementById("stage-char-name").textContent = `${char.emoji} ${char.name}`;
  document.getElementById("stage-char-kart").textContent = char.kartName;
}

// Drag / Swipe untuk memutar karakter di tengah layar
const dragZone = document.getElementById("turntable-drag-zone");
dragZone.addEventListener("pointerdown", (e) => {
  isDraggingStage = true;
  lastDragX = e.clientX;
  audio.unlock();
});
window.addEventListener("pointermove", (e) => {
  if (!isDraggingStage) return;
  const dx = e.clientX - lastDragX;
  lastDragX = e.clientX;
  stageYaw += dx * 0.012;
});
window.addEventListener("pointerup", () => {
  isDraggingStage = false;
});

// ==================== BANGUN DUNIA & STATE GAME ====================
let currentTrackIdx = Math.max(0, TRACKS.findIndex((t) => t.id === saveData.selectedTrack));
let activeTrackData = buildTrackEnvironment(scene, worldGroup, TRACKS[currentTrackIdx]);

let gameState = "menu"; // menu | racing | paused | finished
let currentMode = "casual"; // casual | rank
let activeDrawerTab = "standard";

let racers = [];
let itemBoxes = [];
let activeRockets = [];
let raceTime = 0;
let bannerTimer = null;

// State Pemain & 3 Mekanik Khas Sunnyspoke
let driftCharge = 0;
let driftDir = 0;
let flowChain = 1; // x1 -> x2 -> x3
let flowProgress = 0;
let cleanDriftCount = 0;
let hopCooldown = 0;
let hopHeight = 0;
let playerItem = null;
let shieldTimer = 0;
let shieldActivatedAt = 0;

const keys = {};
const touchInput = { left: false, right: false, gas: false, brake: false, drift: false };

function showBanner(msg) {
  const el = document.getElementById("hud-banner");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove("show"), 1500);
}

// ==================== KOTAK ITEM & BALAPAN ====================
const ITEM_POOL = ["turbo", "rocket", "shield"];
const ITEM_META = {
  turbo: { icon: "⚡", label: "Pop Turbo" },
  rocket: { icon: "🚀", label: "Pop Roket" },
  shield: { icon: "🛡️", label: "Leaf Shield" }
};

function spawnItemBoxes() {
  itemBoxes.forEach((b) => worldGroup.remove(b.mesh));
  itemBoxes = [];

  const boxGeo = new THREE.BoxGeometry(1.35, 1.35, 1.35);
  const boxMat = createToonMat(0xfbbf24);

  for (let i = 0; i < 8; i++) {
    const t = (i + 1) / 9;
    const pt = activeTrackData.curve.getPointAt(t);
    const tan = activeTrackData.curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const lane = ((i % 3) - 1) * (activeTrackData.halfW * 0.48);

    const mesh = new THREE.Mesh(boxGeo, boxMat);
    mesh.position.set(pt.x + right.x * lane, 1.15, pt.z + right.z * lane);
    attachInkOutline(mesh, 1.05);
    worldGroup.add(mesh);

    itemBoxes.push({ mesh, cooldown: 0 });
  }
}

function initRacers() {
  racers.forEach((r) => scene.remove(r.mesh));
  racers = [];

  const track = TRACKS[currentTrackIdx];
  const playerChar = CHARACTERS.find((c) => c.id === saveData.selectedChar) || CHARACTERS[0];

  // Total 5 Pembalap: 1 Pemain + 4 AI seimbang
  const aiCandidates = CHARACTERS.filter((c) => c.id !== playerChar.id && c.category === "standard");
  const roster = [playerChar];

  // Jika level cocok dengan Boss sirkuit, masukkan Boss sebagai AI #1
  const isBossMatch =
    currentMode === "casual" &&
    track.bossLevel &&
    saveData.level >= track.bossLevel;

  if (isBossMatch) {
    const bossChar = CHARACTERS.find((c) => c.unlockType === `boss${track.bossLevel}`);
    if (bossChar) roster.push(bossChar);
  }

  for (let i = 0; roster.length < 5; i++) {
    roster.push(aiCandidates[i % aiCandidates.length]);
  }

  const startPt = activeTrackData.curve.getPointAt(0);
  const startTan = activeTrackData.curve.getTangentAt(0).normalize();
  const startRight = new THREE.Vector3(-startTan.z, 0, startTan.x).normalize();
  const startYaw = Math.atan2(startTan.x, startTan.z);

  roster.forEach((char, idx) => {
    const isPlayer = idx === 0;
    const isBoss = !isPlayer && char.category === "boss";
    const mesh = buildFullRacerMesh(char);
    if (isBoss) mesh.scale.setScalar(1.24);

    const row = Math.floor(idx / 2);
    const col = idx % 2 === 0 ? -2.3 : 2.3;
    mesh.position.set(
      startPt.x - startTan.x * (row * 4.6) + startRight.x * col,
      0,
      startPt.z - startTan.z * (row * 4.6) + startRight.z * col
    );
    mesh.rotation.y = startYaw;
    scene.add(mesh);

    racers.push({
      char,
      isPlayer,
      isBoss,
      mesh,
      speed: 0,
      yaw: startYaw,
      boostTimer: 0,
      spinTimer: 0,
      lap: 1,
      progress: 0,
      aiLaneOffset: col * 0.85,
      aiItemCooldown: 4.5 + idx * 1.6
    });
  });

  document.getElementById("hud-avatar").textContent = playerChar.emoji;
  playerItem = null;
  shieldTimer = 0;
  driftCharge = 0;
  driftDir = 0;
  flowChain = 1;
  flowProgress = 0;
  cleanDriftCount = 0;
  hopCooldown = 0;
  hopHeight = 0;
  raceTime = 0;
  updateItemHud();
}

function updateItemHud() {
  const btn = document.getElementById("btn-item");
  const icon = document.getElementById("hud-item-icon");
  const lbl = document.getElementById("hud-item-label");

  if (playerItem) {
    icon.textContent = ITEM_META[playerItem].icon;
    lbl.textContent = ITEM_META[playerItem].label;
    btn.classList.add("has-item");
  } else {
    icon.textContent = shieldTimer > 0 ? "🛡️" : "🎁";
    lbl.textContent = shieldTimer > 0 ? "Shield Aktif" : "Kosong";
    btn.classList.remove("has-item");
  }
}

function triggerPlayerItem() {
  if (!playerItem || gameState !== "racing") return;
  const p = racers[0];

  if (playerItem === "turbo") {
    p.boostTimer = 1.45;
    audio.playBoost();
    showBanner("⚡ POP TURBO!");
  } else if (playerItem === "shield") {
    shieldTimer = 4.0;
    shieldActivatedAt = raceTime;
    audio.playPickup();
    showBanner("🛡️ LEAF SHIELD AKTIF!");
  } else if (playerItem === "rocket") {
    audio.playBoost();
    showBanner("🚀 POP ROKET!");
    const rMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 10, 10),
      createToonMat(0xea580c)
    );
    attachInkOutline(rMesh, 1.06);
    rMesh.position.copy(p.mesh.position).add(new THREE.Vector3(0, 0.9, 0));
    scene.add(rMesh);

    activeRockets.push({
      mesh: rMesh,
      fromPlayer: true,
      vx: Math.sin(p.yaw) * 58,
      vz: Math.cos(p.yaw) * 58,
      life: 2.3
    });
  }

  playerItem = null;
  updateItemHud();
}

function triggerCrestHop() {
  if (gameState !== "racing" || hopCooldown > 0) return;
  const p = racers[0];
  if (p.speed < 10) return;

  hopCooldown = 1.35;
  hopHeight = 1.25;
  p.boostTimer = Math.max(p.boostTimer, 0.55);
  flowProgress = Math.min(100, flowProgress + 35);
  audio.playHop();
  showBanner("🍃 CREST HOP BOOST!");
}

// ==================== MULAI & SELESAI BALAPAN ====================
function startRace() {
  const track = TRACKS[currentTrackIdx];
  if (saveData.level < track.unlockLevel) {
    audio.playThud();
    return;
  }

  audio.unlock();
  audio.playPop();
  audio.playMusic("race");

  stageGroup.visible = false;
  document.getElementById("menu-screen").classList.add("hidden");
  document.getElementById("finish-screen").classList.add("hidden");
  document.getElementById("hud-top").classList.remove("hidden");
  if (isMobile) {
    document.getElementById("touch-controls").classList.remove("hidden");
  }

  activeTrackData = buildTrackEnvironment(scene, worldGroup, track);
  spawnItemBoxes();
  initRacers();

  gameState = "racing";
  showBanner(currentMode === "rank" ? "🏆 MODE RANK — MULAI!" : `🌲 ${track.name.toUpperCase()}`);
}

function finishRace(playerPosIdx) {
  if (gameState === "finished") return;
  gameState = "finished";
  audio.stopEngine();
  audio.playChime();
  document.getElementById("touch-controls").classList.add("hidden");

  const track = TRACKS[currentTrackIdx];
  const earnedCoins = Math.max(45, (5 - playerPosIdx) * 60 + (currentMode === "rank" ? 50 : 0));
  const earnedExp = Math.max(35, (5 - playerPosIdx) * 28 + 35);

  saveData.coins += earnedCoins;
  saveData.exp += earnedExp;

  let extraNote = "";
  while (saveData.exp >= getExpTarget(saveData.level)) {
    saveData.exp -= getExpTarget(saveData.level);
    saveData.level += 1;
    extraNote += ` • ⬆️ Naik ke Lv. ${saveData.level}!`;
  }

  // Unlock karakter Boss jika menang di map terkait
  if (currentMode === "casual" && playerPosIdx === 0 && track.bossLevel && saveData.level >= track.bossLevel) {
    if (track.bossLevel === 10 && !saveData.bossDefeated.b10) {
      saveData.bossDefeated.b10 = true;
      if (!saveData.unlockedChars.includes("elder")) saveData.unlockedChars.push("elder");
      extraNote += " • 🌳 Elder Bark Terbuka!";
    } else if (track.bossLevel === 20 && !saveData.bossDefeated.b20) {
      saveData.bossDefeated.b20 = true;
      if (!saveData.unlockedChars.includes("coral")) saveData.unlockedChars.push("coral");
      extraNote += " • 🦀 Capt. Coral Terbuka!";
    } else if (track.bossLevel === 35 && !saveData.bossDefeated.b35) {
      saveData.bossDefeated.b35 = true;
      if (!saveData.unlockedChars.includes("ignis")) saveData.unlockedChars.push("ignis");
      extraNote += " • 🐲 Ignis Rex Terbuka!";
    }
  }

  if (currentMode === "rank") {
    extraNote += " • " + processRankMatch(saveData, playerPosIdx, cleanDriftCount);
  }

  saveProgress(saveData);

  document.getElementById("finish-title").textContent = `🏁 Posisi #${playerPosIdx + 1} (${raceTime.toFixed(1)} dtk)`;
  document.getElementById("finish-reward-text").textContent =
    `+${earnedCoins} Koin • +${earnedExp} EXP${extraNote}`;

  const sorted = [...racers].sort((a, b) => b.progress - a.progress);
  document.getElementById("finish-tbody").innerHTML = sorted
    .map((r, idx) => `
      <tr>
        <td><b>#${idx + 1}</b></td>
        <td>${r.char.emoji} ${r.char.name} ${r.isPlayer ? "(Kamu)" : r.isBoss ? "(BOSS)" : ""}</td>
        <td>${r.char.kartName}</td>
        <td>${(raceTime + idx * 1.15).toFixed(1)}s</td>
      </tr>
    `)
    .join("");

  document.getElementById("finish-screen").classList.remove("hidden");
}

// ==================== FISIKA BALAPAN & AI 4 PEMBALAP ====================
function stepRacePhysics(dt) {
  raceTime += dt;
  const p = racers[0];

  if (shieldTimer > 0) {
    shieldTimer = Math.max(0, shieldTimer - dt);
    if (shieldTimer === 0) updateItemHud();
  }
  if (hopCooldown > 0) hopCooldown = Math.max(0, hopCooldown - dt);
  if (hopHeight > 0) hopHeight = Math.max(0, hopHeight - dt * 3.4);

  // Update Flow Chain (x1 -> x2 -> x3)
  if (flowProgress >= 100 && flowChain < 3) {
    flowChain += 1;
    flowProgress = 0;
    showBanner(`✨ FLOW CHAIN x${flowChain}!`);
  }

  // Kotak Item
  itemBoxes.forEach((box) => {
    if (box.cooldown > 0) {
      box.cooldown -= dt;
      box.mesh.visible = false;
      return;
    }
    box.mesh.visible = true;
    box.mesh.rotation.y += dt * 2.1;

    if (p.mesh.position.distanceTo(box.mesh.position) < 2.25 && !playerItem) {
      playerItem = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
      box.cooldown = 4.5;
      audio.playPickup();
      updateItemHud();
    }
  });

  // Proyektil Roket & Mekanik Item Deflect
  for (let i = activeRockets.length - 1; i >= 0; i--) {
    const rk = activeRockets[i];
    rk.life -= dt;
    rk.mesh.position.x += rk.vx * dt;
    rk.mesh.position.z += rk.vz * dt;

    let hit = false;
    for (let j = 0; j < racers.length; j++) {
      if (rk.fromPlayer && j === 0) continue;
      if (!rk.fromPlayer && j !== 0) continue;

      if (rk.mesh.position.distanceTo(racers[j].mesh.position) < 2.4) {
        if (j === 0 && shieldTimer > 0) {
          // Item Deflect jika Shield baru saja diaktifkan <= 0.65 dtk
          const justActivated = raceTime - shieldActivatedAt <= 0.65;
          shieldTimer = 0;
          updateItemHud();
          if (justActivated) {
            p.boostTimer = 1.4;
            audio.playBoost();
            showBanner("⚔️ ITEM DEFLECT TURBO!");
          } else {
            audio.playPickup();
            showBanner("🛡️ SERANGAN TERTANGKIS!");
          }
        } else {
          racers[j].spinTimer = 1.05;
          racers[j].speed *= 0.48;
          audio.playThud();
        }
        hit = true;
        break;
      }
    }

    if (hit || rk.life <= 0) {
      scene.remove(rk.mesh);
      activeRockets.splice(i, 1);
    }
  }

  // Update 5 Pembalap (1 Pemain + 4 AI)
  racers.forEach((r, idx) => {
    if (r.boostTimer > 0) r.boostTimer -= dt;
    if (r.spinTimer > 0) {
      r.spinTimer -= dt;
      r.mesh.rotation.y += dt * 11;
    }

    const flowMult = r.isPlayer ? 1 + (flowChain - 1) * 0.045 : 1.0;
    const baseTopSpeed = 32 * r.char.speed * flowMult * (r.boostTimer > 0 ? 1.36 : 1.0);
    const accelPower = 23 * r.char.accel;

    let throttle = 0;
    let steer = 0;

    if (r.isPlayer) {
      const autoG = isMobile && saveData.autoGas;
      const up = keys["KeyW"] || keys["ArrowUp"] || touchInput.gas || autoG;
      const down = keys["KeyS"] || keys["ArrowDown"] || touchInput.brake;
      const left = keys["KeyA"] || keys["ArrowLeft"] || touchInput.left;
      const right = keys["KeyD"] || keys["ArrowRight"] || touchInput.right;
      const wantsDrift = Boolean(keys["Space"] || keys["ShiftLeft"] || keys["ShiftRight"] || touchInput.drift);

      if (up) throttle += 1;
      if (down) throttle -= 0.7;
      if (left) steer += 1;
      if (right) steer -= 1;

      if (wantsDrift && Math.abs(steer) > 0.1 && r.speed > 11) {
        driftDir = Math.sign(steer);
        driftCharge = Math.min(2.2, driftCharge + dt * r.char.drift * (1 + (flowChain - 1) * 0.12));
        flowProgress = Math.min(100, flowProgress + dt * 28);
      } else {
        if (driftCharge >= 1.45) {
          r.boostTimer = 1.25;
          cleanDriftCount += 1;
          flowProgress = Math.min(100, flowProgress + 45);
          audio.playBoost();
          showBanner("🌟 SUPER TURBO!");
        } else if (driftCharge >= 0.65) {
          r.boostTimer = 0.72;
          flowProgress = Math.min(100, flowProgress + 25);
          audio.playBoost();
          showBanner("⚡ MINI TURBO!");
        }
        driftCharge = 0;
        driftDir = 0;
      }

      r.mesh.position.y = Math.sin((hopHeight / 1.25) * Math.PI) * 0.95;
    } else {
      // Algoritma AI Seimbang: Pengereman Tikungan & Penghindaran Rintangan
      const lookAheadT = ((r.progress % 1) + 0.05) % 1;
      const farAheadT = ((r.progress % 1) + 0.11) % 1;
      const targetPt = activeTrackData.curve.getPointAt(lookAheadT);
      const farPt = activeTrackData.curve.getPointAt(farAheadT);
      const tan = activeTrackData.curve.getTangentAt(lookAheadT).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      // Hindari rintangan di depan
      let avoidShift = r.aiLaneOffset;
      for (const obs of activeTrackData.obstacles) {
        const dObs = Math.hypot(obs.x - r.mesh.position.x, obs.z - r.mesh.position.z);
        if (dObs < 11) {
          avoidShift = obs.x > targetPt.x ? -activeTrackData.halfW * 0.45 : activeTrackData.halfW * 0.45;
          break;
        }
      }

      const aimX = targetPt.x + right.x * avoidShift;
      const aimZ = targetPt.z + right.z * avoidShift;
      const desiredYaw = Math.atan2(aimX - r.mesh.position.x, aimZ - r.mesh.position.z);

      let yawDiff = desiredYaw - r.yaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

      steer = Math.max(-1, Math.min(1, yawDiff * 2.3));

      // Pengereman realistis sebelum tikungan tajam
      const cornerAngle = Math.abs(Math.atan2(farPt.x - targetPt.x, farPt.z - targetPt.z) - r.yaw);
      const paceSkill = r.isBoss ? 1.02 : 0.91 + (idx % 3) * 0.025;
      throttle = cornerAngle > 0.85 ? paceSkill * 0.74 : paceSkill;

      // AI kadang memakai item roket/turbo secara adil
      r.aiItemCooldown -= dt;
      if (r.aiItemCooldown <= 0) {
        r.aiItemCooldown = 6.5 + idx * 1.5;
        if (idx === 1 && r.progress < racers[0].progress) {
          const rkMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), createToonMat(0xef4444));
          rkMesh.position.copy(r.mesh.position).add(new THREE.Vector3(0, 0.9, 0));
          scene.add(rkMesh);
          activeRockets.push({
            mesh: rkMesh,
            fromPlayer: false,
            vx: Math.sin(r.yaw) * 48,
            vz: Math.cos(r.yaw) * 48,
            life: 2.0
          });
        } else {
          r.boostTimer = 0.75;
        }
      }
    }

    if (throttle > 0) {
      r.speed = Math.min(baseTopSpeed * throttle, r.speed + accelPower * dt);
    } else if (throttle < 0) {
      r.speed = Math.max(-10, r.speed + throttle * 20 * dt);
    } else {
      r.speed *= Math.pow(0.45, dt);
    }

    const turnRate = (driftDir !== 0 ? driftDir * 0.88 + steer * 0.45 : steer) * (r.speed >= -0.5 ? 1 : -1);
    if (r.spinTimer <= 0) {
      r.yaw += turnRate * 2.2 * dt;
      r.mesh.rotation.y = r.yaw;
    }

    r.mesh.position.x += Math.sin(r.yaw) * r.speed * dt;
    r.mesh.position.z += Math.cos(r.yaw) * r.speed * dt;

    // Tabrakan Rintangan Lintasan
    for (const obs of activeTrackData.obstacles) {
      const dx = r.mesh.position.x - obs.x;
      const dz = r.mesh.position.z - obs.z;
      const dist = Math.hypot(dx, dz);
      if (dist < obs.radius + 0.9) {
        const pushX = (dx / (dist || 1)) * (obs.radius + 0.95);
        const pushZ = (dz / (dist || 1)) * (obs.radius + 0.95);
        r.mesh.position.x = obs.x + pushX;
        r.mesh.position.z = obs.z + pushZ;
        r.speed *= 0.62;
        if (r.isPlayer) {
          flowChain = 1;
          flowProgress = 0;
          audio.playThud();
        }
      }
    }

    // Pembatas Pagar Bertema (Tanpa Off-Road Nyangkut)
    let closestDistSq = Infinity;
    let closestPt = activeTrackData.curve.getPointAt(0);
    let closestT = 0;

    for (let s = 0; s < 140; s++) {
      const ts = s / 140;
      const cp = activeTrackData.curve.getPointAt(ts);
      const dSq = (cp.x - r.mesh.position.x) ** 2 + (cp.z - r.mesh.position.z) ** 2;
      if (dSq < closestDistSq) {
        closestDistSq = dSq;
        closestPt = cp;
        closestT = ts;
      }
    }

    const distCenter = Math.sqrt(closestDistSq);
    const maxAllowed = activeTrackData.halfW - 0.65;
    if (distCenter > maxAllowed) {
      const toCX = closestPt.x - r.mesh.position.x;
      const toCZ = closestPt.z - r.mesh.position.z;
      const len = Math.hypot(toCX, toCZ) || 1;
      r.mesh.position.x = closestPt.x - (toCX / len) * maxAllowed;
      r.mesh.position.z = closestPt.z - (toCZ / len) * maxAllowed;

      if (r.isPlayer && r.speed > 10) {
        if (flowChain > 1) {
          flowChain = 1;
          flowProgress = 0;
          showBanner("💥 PAGAR! FLOW RESET");
        }
        audio.playThud();
      }
      r.speed *= 0.74;
    }

    // Hitung Lap & Progres
    const prevFrac = r.progress % 1;
    if (prevFrac > 0.82 && closestT < 0.18) {
      r.lap += 1;
      if (r.isPlayer) {
        if (r.lap > 3) {
          finishRace(getPlayerPositionIndex());
          return;
        }
        audio.playChime();
        showBanner(r.lap === 3 ? "🔥 LAP TERAKHIR!" : `🏁 LAP ${r.lap}/3`);
      }
    }
    r.progress = r.lap - 1 + closestT;

    // Animasi roda & syal
    r.mesh.userData.wheels.forEach((w) => {
      w.rotation.x += r.speed * dt * 0.65;
    });
    if (r.mesh.userData.scarfTail) {
      r.mesh.userData.scarfTail.rotation.y = -0.25 + Math.sin(raceTime * 10 + idx) * 0.18;
    }
  });

  // Kamera mengikuti kart pemain dengan halus
  const targetLook = p.mesh.position.clone().add(new THREE.Vector3(0, 1.45, 0));
  const desiredCam = p.mesh.position.clone().add(
    new THREE.Vector3(-Math.sin(p.yaw) * 8.4, 5.1, -Math.cos(p.yaw) * 8.4)
  );
  camera.position.lerp(desiredCam, Math.min(1, dt * 8.5));
  camera.lookAt(targetLook);

  // Suara mesin dinamis
  audio.updateEngine(Math.max(0, p.speed / 34), true);

  // Update HUD
  const posIdx = getPlayerPositionIndex();
  document.getElementById("hud-pos").textContent = `${posIdx + 1}/5`;
  document.getElementById("hud-lap").textContent = `Lap ${Math.min(3, p.lap)}/3`;
  document.getElementById("hud-speed").textContent = `${Math.max(0, Math.round(p.speed * 4.2))} km/j`;

  const flowEl = document.getElementById("hud-flow");
  flowEl.textContent = `Flow x${flowChain}`;
  flowEl.classList.toggle("hot", flowChain > 1);

  const mins = Math.floor(raceTime / 60);
  const secs = (raceTime % 60).toFixed(1).padStart(4, "0");
  document.getElementById("hud-timer").textContent = `${mins}:${secs}`;

  const driftFill = document.getElementById("hud-drift-fill");
  const pct = driftCharge > 0 ? Math.min(100, (driftCharge / 1.45) * 100) : flowProgress;
  driftFill.style.width = `${pct}%`;
  driftFill.style.background = driftCharge >= 1.45 ? "#fbbf24" : driftCharge > 0 ? "#38bdf8" : "#86efac";
}

function getPlayerPositionIndex() {
  const pProg = racers[0].progress;
  let pos = 0;
  for (let i = 1; i < racers.length; i++) {
    if (racers[i].progress > pProg) pos += 1;
  }
  return pos;
}

// ==================== LOOP RENDER UTAMA ====================
let lastFrameTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (gameState === "racing") {
    stepRacePhysics(dt);
  } else {
    // Mode Lobby: Panggung kayu berputar pelan di tengah dengan latar hutan pinus tenang
    stageGroup.visible = true;
    if (!isDraggingStage) {
      stageYaw += dt * 0.42;
    }
    stageGroup.rotation.y = stageYaw;

    const slowOrbit = now * 0.00009;
    stageGroup.position.set(55 + Math.cos(slowOrbit) * 12, 16, -20 + Math.sin(slowOrbit) * 12);
    stageGroup.lookAt(55 + Math.cos(slowOrbit + 0.4) * 28, 16, -20 + Math.sin(slowOrbit + 0.4) * 28);
    stageGroup.rotation.y = stageYaw;

    camera.position.set(
      stageGroup.position.x + 0.25,
      stageGroup.position.y + 2.35,
      stageGroup.position.z + 6.3
    );
    camera.lookAt(stageGroup.position.x + 0.15, stageGroup.position.y + 1.25, stageGroup.position.z);
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

// ==================== RENDER UI LOBBY & LACI PEMBALAP ====================
function isCharacterUnlocked(char) {
  if (saveData.unlockedChars.includes(char.id)) return true;
  if (char.unlockType === "free") return true;
  if (char.unlockType === "boss10" && saveData.bossDefeated.b10) return true;
  if (char.unlockType === "boss20" && saveData.bossDefeated.b20) return true;
  if (char.unlockType === "boss35" && saveData.bossDefeated.b35) return true;
  return false;
}

function renderLobbyUI() {
  document.getElementById("ui-level").textContent =
    `Lv. ${saveData.level} (${saveData.exp}/${getExpTarget(saveData.level)} EXP)`;
  document.getElementById("ui-coins").textContent = `🪙 ${saveData.coins} Koin`;
  document.getElementById("ui-rank").textContent = `🏆 ${formatRankLabel(saveData.rank)}`;

  document.getElementById("btn-autogas").textContent = `Auto-Gas: ${saveData.autoGas ? "ON" : "OFF"}`;
  document.getElementById("btn-sound-toggle").textContent = `🔊 Audio: ${audio.enabled ? "ON" : "OFF"}`;

  // Sirkuit terpilih
  const track = TRACKS[currentTrackIdx];
  const trackUnlocked = saveData.level >= track.unlockLevel;
  const diffBadge = document.getElementById("track-diff-badge");
  diffBadge.textContent = track.difficulty;
  diffBadge.className = `diff-badge ${track.diffClass}`;

  document.getElementById("track-name").textContent = trackUnlocked
    ? track.name
    : `🔒 ${track.name}`;
  document.getElementById("track-sub").textContent = trackUnlocked
    ? track.subtitle
    : `Terkunci • Capai Level ${track.unlockLevel}`;

  const startBtn = document.getElementById("btn-start-race");
  startBtn.textContent = trackUnlocked
    ? "▶ MULAI BALAPAN"
    : `🔒 TERBUKA DI LV. ${track.unlockLevel}`;
  startBtn.style.opacity = trackUnlocked ? "1" : "0.65";

  // Mode Biasa vs Rank
  const rankUnlocked = saveData.level >= 5;
  const rankBtn = document.getElementById("mode-rank");
  rankBtn.classList.toggle("locked", !rankUnlocked);
  rankBtn.classList.toggle("active", currentMode === "rank" && rankUnlocked);
  document.getElementById("mode-casual").classList.toggle("active", currentMode === "casual");

  document.getElementById("rank-lock-tag").textContent = rankUnlocked ? "TERBUKA" : "🔒 Lv. 5";
  document.getElementById("rank-desc").textContent = rankUnlocked
    ? formatRankLabel(saveData.rank)
    : `Terkunci • Capai Level 5 (Sekarang Lv. ${saveData.level})`;

  const rankPanel = document.getElementById("rank-detail-box");
  rankPanel.classList.toggle("hidden", !(currentMode === "rank" && rankUnlocked));
  if (currentMode === "rank" && rankUnlocked) {
    document.getElementById("rank-status-text").textContent = formatRankLabel(saveData.rank);
    document.getElementById("turbo-pts-label").textContent = `${saveData.rank.turboPoints}/100`;
    document.getElementById("turbo-pts-bar").style.width = `${saveData.rank.turboPoints}%`;
    document.getElementById("shield-pts-label").textContent = `${saveData.rank.shieldPoints}/100`;
    document.getElementById("shield-pts-bar").style.width = `${saveData.rank.shieldPoints}%`;
  }

  // Laci Pembalap (Tab aktif)
  document.querySelectorAll(".d-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === activeDrawerTab);
  });

  const listEl = document.getElementById("racer-list");
  listEl.innerHTML = "";
  const filteredChars = CHARACTERS.filter((c) => c.category === activeDrawerTab);

  filteredChars.forEach((char) => {
    const unlocked = isCharacterUnlocked(char);
    const selected = saveData.selectedChar === char.id;

    const card = document.createElement("button");
    card.className = `racer-card ${selected ? "selected" : ""} ${!unlocked ? "locked" : ""}`;
    card.innerHTML = `
      <div class="racer-ico">${char.emoji}</div>
      <div class="racer-meta">
        <div class="racer-name-row">
          <span>${char.name}</span>
          <span>${unlocked ? (selected ? "✅" : "") : "🔒"}</span>
        </div>
        <div class="racer-kart-txt">${char.kartName}</div>
        <div class="racer-price-tag">${unlocked ? "Siap Dipakai" : char.unlockText}</div>
      </div>
    `;

    card.onclick = () => {
      audio.playPop();
      if (unlocked) {
        saveData.selectedChar = char.id;
        saveProgress(saveData);
        refreshShowcaseCharacter();
        renderLobbyUI();
      } else if (char.unlockType === "coin") {
        if (saveData.coins >= char.price) {
          saveData.coins -= char.price;
          saveData.unlockedChars.push(char.id);
          saveData.selectedChar = char.id;
          saveProgress(saveData);
          audio.playPickup();
          refreshShowcaseCharacter();
          renderLobbyUI();
        } else {
          audio.playThud();
          alert(`Koin belum cukup! Butuh ${char.price} Koin untuk membuka ${char.name}.`);
        }
      } else {
        audio.playThud();
        alert(`${char.name} masih terkunci (${char.unlockText}).`);
      }
    };

    listEl.appendChild(card);
  });
}

// ==================== EVENT LISTENERS UI & KONTROL ====================
document.getElementById("btn-prev-track").onclick = () => {
  audio.playPop();
  currentTrackIdx = (currentTrackIdx - 1 + TRACKS.length) % TRACKS.length;
  saveData.selectedTrack = TRACKS[currentTrackIdx].id;
  saveProgress(saveData);
  activeTrackData = buildTrackEnvironment(scene, worldGroup, TRACKS[currentTrackIdx]);
  renderLobbyUI();
};

document.getElementById("btn-next-track").onclick = () => {
  audio.playPop();
  currentTrackIdx = (currentTrackIdx + 1) % TRACKS.length;
  saveData.selectedTrack = TRACKS[currentTrackIdx].id;
  saveProgress(saveData);
  activeTrackData = buildTrackEnvironment(scene, worldGroup, TRACKS[currentTrackIdx]);
  renderLobbyUI();
};

document.querySelectorAll(".d-tab").forEach((tabBtn) => {
  tabBtn.onclick = () => {
    audio.playPop();
    activeDrawerTab = tabBtn.dataset.tab;
    renderLobbyUI();
  };
});

document.getElementById("mode-casual").onclick = () => {
  audio.playPop();
  currentMode = "casual";
  renderLobbyUI();
};

document.getElementById("mode-rank").onclick = () => {
  if (saveData.level < 5) {
    audio.playThud();
    return;
  }
  audio.playPop();
  currentMode = "rank";
  renderLobbyUI();
};

document.getElementById("btn-autogas").onclick = () => {
  audio.playPop();
  saveData.autoGas = !saveData.autoGas;
  saveProgress(saveData);
  renderLobbyUI();
};

document.getElementById("btn-sound-toggle").onclick = () => {
  const on = audio.toggle();
  if (on) {
    audio.playPop();
    audio.playMusic(gameState === "racing" ? "race" : "lobby");
  }
  renderLobbyUI();
};

document.getElementById("btn-start-race").onclick = startRace;
document.getElementById("btn-race-again").onclick = startRace;
document.getElementById("btn-item").onclick = triggerPlayerItem;

// Buku Panduan (Auto-Pause saat in-game)
let pausedByGuide = false;
function openGuide() {
  audio.playPop();
  if (gameState === "racing") {
    gameState = "paused";
    pausedByGuide = true;
    audio.stopEngine();
  } else {
    pausedByGuide = false;
  }
  document.getElementById("guide-screen").classList.remove("hidden");
}

function closeGuide() {
  audio.playPop();
  document.getElementById("guide-screen").classList.add("hidden");
  if (pausedByGuide) {
    gameState = "racing";
    pausedByGuide = false;
  }
}

document.getElementById("btn-open-guide").onclick = openGuide;
document.getElementById("btn-guide-ingame").onclick = openGuide;
document.getElementById("btn-close-guide").onclick = closeGuide;
document.getElementById("btn-close-guide-x").onclick = closeGuide;

// Pause & Kembali ke Lobby
document.getElementById("btn-pause").onclick = () => {
  if (gameState !== "racing") return;
  audio.playPop();
  audio.stopEngine();
  gameState = "paused";
  document.getElementById("pause-screen").classList.remove("hidden");
};

document.getElementById("btn-resume").onclick = () => {
  audio.playPop();
  document.getElementById("pause-screen").classList.add("hidden");
  gameState = "racing";
};

function returnToLobby() {
  audio.playPop();
  audio.stopEngine();
  audio.playMusic("lobby");
  gameState = "menu";

  racers.forEach((r) => scene.remove(r.mesh));
  racers = [];
  activeRockets.forEach((rk) => scene.remove(rk.mesh));
  activeRockets = [];

  document.getElementById("pause-screen").classList.add("hidden");
  document.getElementById("finish-screen").classList.add("hidden");
  document.getElementById("hud-top").classList.add("hidden");
  document.getElementById("touch-controls").classList.add("hidden");
  document.getElementById("menu-screen").classList.remove("hidden");

  refreshShowcaseCharacter();
  renderLobbyUI();
}

document.getElementById("btn-quit-lobby").onclick = returnToLobby;
document.getElementById("btn-back-lobby").onclick = returnToLobby;

// Keyboard Controls (Laptop)
window.addEventListener("keydown", (e) => {
  if (!keys[e.code] && (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight")) {
    triggerCrestHop();
  }
  keys[e.code] = true;

  if (e.code === "KeyE" || e.code === "Enter") triggerPlayerItem();
  if (e.code === "KeyH") {
    const isHidden = document.getElementById("guide-screen").classList.contains("hidden");
    if (isHidden) openGuide();
    else closeGuide();
  }
  if (e.code === "Escape" && gameState === "racing") {
    document.getElementById("btn-pause").click();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

// Touch Controls (Mobile)
function bindTouchButton(id, prop, onPressExtra = null) {
  const el = document.getElementById(id);
  const setVal = (v) => {
    touchInput[prop] = v;
    el.classList.toggle("pressed", v);
    if (v) {
      audio.unlock();
      if (onPressExtra) onPressExtra();
    }
  };
  el.addEventListener("touchstart", (e) => {
    e.preventDefault();
    setVal(true);
  }, { passive: false });
  el.addEventListener("touchend", (e) => {
    e.preventDefault();
    setVal(false);
  }, { passive: false });
  el.addEventListener("touchcancel", () => setVal(false));
}

bindTouchButton("t-left", "left");
bindTouchButton("t-right", "right");
bindTouchButton("t-gas", "gas");
bindTouchButton("t-brake", "brake");
bindTouchButton("t-drift", "drift", triggerCrestHop);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Inisialisasi Awal
refreshShowcaseCharacter();
renderLobbyUI();
