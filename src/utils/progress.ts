import { Empire, PlayerProgress } from '../types';

const STORAGE_KEY = 'echo_of_time_progress_v3';

export interface RankInfo {
  title: string;
  badge: string;
  level: number;
  nextXp: number;
  currentFloor: number;
}

export const RANKS = [
  { min: 0, title: 'Novice Scout', badge: '🧭', perk: 'Access 25 Starter Empires & 6 Game Modes' },
  { min: 400, title: 'Royal Chronicler', badge: '📜', perk: 'First XP Milestone & Historian Prestige Title' },
  { min: 1100, title: 'Master Cartographer', badge: '🗺️', perk: '2x Imperial Chests Earned & Map Veteran Badge' },
  { min: 2200, title: 'Imperial Commander', badge: '⚔️', perk: '4x Imperial Chests & Elite Tactician Title' },
  { min: 4000, title: 'Caesar & Khan', badge: '👑', perk: '8x Imperial Chests & Conqueror Prestige' },
  { min: 7000, title: 'Grand Emperor of Time', badge: '⏳', perk: 'Supreme Rank — Master of All 60 World Empires' },
];

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadProgress(): PlayerProgress {
  const today = getTodayKey();
  const fallback: PlayerProgress = {
    xp: 0,
    conqueredIds: [],
    unlockedCardIds: ['ottoman'],
    adWatchCounts: {},
    tempUnlocks: {},
    bestStreak: 0,
    bestBiggerStreak: 0,
    dailyCompletedDay: null,
    dailyAttempts: 0,
    streakDays: 1,
    lastPlayedDay: today,
    questDay: today,
    qExplored: 0,
    qBiggerStreak3: false,
    qAccuratePin: false,
    qClaimed: [],
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = { ...fallback, ...JSON.parse(raw) } as PlayerProgress;
    if (parsed.lastPlayedDay !== today) {
      const prev = parsed.lastPlayedDay ? new Date(parsed.lastPlayedDay) : null;
      const cur = new Date(today);
      if (prev && (cur.getTime() - prev.getTime()) / 86400000 <= 1.5) {
        parsed.streakDays = (parsed.streakDays || 1) + 1;
      } else {
        parsed.streakDays = 1;
      }
      parsed.lastPlayedDay = today;
    }
    if (parsed.questDay !== today) {
      parsed.questDay = today;
      parsed.qExplored = 0;
      parsed.qBiggerStreak3 = false;
      parsed.qAccuratePin = false;
      parsed.qClaimed = [];
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveProgress(p: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

export function checkEmpireAccess(
  emp: Empire,
  isPro: boolean,
  progress: PlayerProgress,
  nowMs = Date.now()
): { unlocked: boolean; isTemp: boolean; hoursLeft: number; adsWatched: number } {
  if (isPro || emp.tier === 'free') {
    return { unlocked: true, isTemp: false, hoursLeft: 0, adsWatched: 3 };
  }
  if (emp.tier === 'pro') {
    return { unlocked: false, isTemp: false, hoursLeft: 0, adsWatched: 0 };
  }
  const adsWatched = progress.adWatchCounts?.[emp.id] || 0;
  if (adsWatched >= 3) {
    return { unlocked: true, isTemp: false, hoursLeft: 0, adsWatched };
  }
  const expiry = progress.tempUnlocks?.[emp.id] || 0;
  if (expiry > nowMs) {
    const hoursLeft = Math.max(1, Math.ceil((expiry - nowMs) / 3600000));
    return { unlocked: true, isTemp: true, hoursLeft, adsWatched };
  }
  return { unlocked: false, isTemp: false, hoursLeft: 0, adsWatched };
}

export function getRank(xp: number): RankInfo {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].min) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1];
  return {
    title: current.title,
    badge: current.badge,
    level: idx + 1,
    currentFloor: current.min,
    nextXp: next ? next.min : current.min + 3000,
  };
}

export function haversineKm(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
}
