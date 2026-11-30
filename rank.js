// Sistem Level Konsisten, Mode Rank (Lv. 5), Turbo Boost, Bumper Shield & Penyimpanan
export const RANK_TIERS = [
  { name: "Rookie", divisions: 3, pistonsPerDiv: 3, delta: [1, 1, 1, 0, 0] },
  { name: "Cruiser", divisions: 3, pistonsPerDiv: 3, delta: [1, 1, 1, 0, -1] },
  { name: "Sprinter", divisions: 4, pistonsPerDiv: 4, delta: [1, 1, 0, -1, -1] },
  { name: "Drifter", divisions: 4, pistonsPerDiv: 4, delta: [1, 1, -1, -1, -1] },
  { name: "Outlaw", divisions: 5, pistonsPerDiv: 5, delta: [1, 0, -1, -1, -1] },
  { name: "Asphalt King", divisions: 5, pistonsPerDiv: 5, delta: [1, -1, -1, -1, -1] },
  { name: "Apex Legend", divisions: 1, pistonsPerDiv: 999999, pointsDelta: [25, 10, 0, -15, -15] }
];

const ROMAN = ["I", "II", "III", "IV", "V"];
const STORAGE_KEY = "sunnyspoke_save_v1";

const DEFAULT_SAVE = {
  level: 1,
  exp: 0,
  coins: 150,
  selectedChar: "pippin",
  selectedTrack: "forest",
  unlockedChars: ["pippin"],
  bossDefeated: { b10: false, b20: false, b35: false },
  rank: {
    tierIdx: 0,
    divIdx: 2,
    pistons: 0,
    apexPoints: 0,
    turboPoints: 0,
    shieldPoints: 0
  },
  autoGas: true
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      bossDefeated: { ...DEFAULT_SAVE.bossDefeated, ...(parsed.bossDefeated || {}) },
      rank: { ...DEFAULT_SAVE.rank, ...(parsed.rank || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

export function getExpTarget(level) {
  return Math.floor(100 * Math.pow(level, 1.45));
}

export function formatRankLabel(rankState) {
  const tier = RANK_TIERS[rankState.tierIdx] || RANK_TIERS[0];
  if (rankState.tierIdx === RANK_TIERS.length - 1) {
    return `${tier.name} (${rankState.apexPoints} Poin)`;
  }
  const divRoman = ROMAN[rankState.divIdx] || "I";
  return `${tier.name} ${divRoman} • ${rankState.pistons}/${tier.pistonsPerDiv} Piston`;
}

export function processRankMatch(saveData, posIndex, cleanFlowBonus) {
  const r = saveData.rank;
  const tier = RANK_TIERS[r.tierIdx];

  // Akumulasi meter Turbo Boost & Bumper Shield
  r.turboPoints = Math.min(100, r.turboPoints + 25 + cleanFlowBonus * 10);
  r.shieldPoints = Math.min(100, r.shieldPoints + 25);

  if (r.tierIdx === RANK_TIERS.length - 1) {
    const pts = tier.pointsDelta[posIndex] ?? -15;
    r.apexPoints = Math.max(0, r.apexPoints + pts);
    return `Apex Legend: ${pts >= 0 ? "+" : ""}${pts} Poin`;
  }

  let delta = tier.delta[posIndex] ?? 0;
  let note = "";

  // Turbo Boost (+1 Piston ekstra jika penuh saat menang)
  if (delta > 0 && r.turboPoints >= 100) {
    delta += 1;
    r.turboPoints = 0;
    note += " • ⚡ Turbo Boost (+1 Piston)!";
  }

  // Bumper Shield (menahan -1 Piston jika penuh saat kalah)
  if (delta < 0 && r.shieldPoints >= 100) {
    delta = 0;
    r.shieldPoints = 0;
    note += " • 🛡️ Bumper Shield Menahan!";
  }

  r.pistons += delta;

  // Promosi divisi / tier
  while (r.pistons >= tier.pistonsPerDiv) {
    r.pistons -= tier.pistonsPerDiv;
    if (r.divIdx > 0) {
      r.divIdx -= 1;
    } else if (r.tierIdx < RANK_TIERS.length - 1) {
      r.tierIdx += 1;
      const nextTier = RANK_TIERS[r.tierIdx];
      r.divIdx = nextTier.divisions - 1;
      r.pistons = 0;
      note += ` • 🎉 Promosi ke ${nextTier.name}!`;
      break;
    } else {
      r.pistons = tier.pistonsPerDiv;
      break;
    }
  }

  // Demosi divisi / tier
  while (r.pistons < 0) {
    if (r.divIdx < tier.divisions - 1) {
      r.divIdx += 1;
      r.pistons += tier.pistonsPerDiv;
    } else if (r.tierIdx > 0) {
      r.tierIdx -= 1;
      const prevTier = RANK_TIERS[r.tierIdx];
      r.divIdx = 0;
      r.pistons = Math.max(0, prevTier.pistonsPerDiv - 1);
      break;
    } else {
      r.pistons = 0;
      break;
    }
  }

  const sign = delta > 0 ? `+${delta}` : `${delta}`;
  return `Rank: ${sign} Piston${note}`;
}
