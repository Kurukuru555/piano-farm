import {
  CROP_MAP,
  CROPS,
  MAX_PLOTS,
  PREMIUM_TIERS,
  QUALITY_MAP,
  QUALITY_ORDER,
} from '../data/catalog';
import {
  CropId,
  EncyclopediaEntry,
  GameState,
  HealthStatus,
  PlotState,
  PremiumTier,
  QualityRank,
} from '../types/game';

export const STORAGE_KEY = 'piano-farm-pxs1100-state-v1';

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const EGG_REQUIRED_POINTS = 7500; // ~20 min (~5,000 keystrokes) per egg
export const EGG_SLOT_PRICES: Record<number, number> = {
  2: 6000,
  3: 25000,
};

export const ROOM_UPGRADE_TIERS: Array<{
  level: number;
  name: string;
  slots: number;
  cost: number;
  minPinomaruLevel: number;
}> = [
  { level: 1, name: '1F 音楽スタジオ', slots: 4, cost: 0, minPinomaruLevel: 1 },
  { level: 2, name: 'ひろびろスタジオ', slots: 6, cost: 8000, minPinomaruLevel: 1 },
  { level: 3, name: '2F 星空テラス', slots: 8, cost: 25000, minPinomaruLevel: 45 },
  { level: 4, name: 'グランドコンサートホール', slots: 10, cost: 60000, minPinomaruLevel: 60 },
  { level: 5, name: '👑 伝説の音楽パレス', slots: 12, cost: 150000, minPinomaruLevel: 75 },
];

export function createFreshEgg(slotIndex: number, nowMs = Date.now()) {
  return {
    slotIndex,
    progress: 0,
    requiredPoints: EGG_REQUIRED_POINTS,
    highNotes: 0,
    lowNotes: 0,
    chordNotes: 0,
    expressiveSum: 0,
    sampleCount: 0,
    startedAt: nowMs,
  };
}

export const STARTER_OUTFIT_IDS = [
  'hat_ribbon',
  'hat_shady_hoodie',
  'face_shady_sunglass',
  'body_shady_furoshiki',
];

export function createInitialState(nowMs = Date.now()): GameState {
  const seeds = CROPS.reduce(
    (acc, crop) => {
      acc[crop.id] = 0;
      return acc;
    },
    {} as Record<CropId, number>
  );
  seeds.radish = 2;
  seeds.komatsuna = 1;

  const encyclopedia = CROPS.reduce(
    (acc, crop) => {
      acc[crop.id] = {
        cropId: crop.id,
        harvestCount: 0,
        bestQuality: null,
      };
      return acc;
    },
    {} as Record<CropId, EncyclopediaEntry>
  );

  const plots: PlotState[] = Array.from({ length: MAX_PLOTS }, (_, index) => ({
    index,
    cropId: index === 0 ? 'radish' : null,
    growthPoints: 0,
    premiumPoints: 0,
    hasCompost: false,
    hasNutritionDrink: false,
    witherPenalty: false,
    plantedAt: index === 0 ? nowMs : null,
  }));

  return {
    coins: 150,
    unlockedPlots: 2,
    plots,
    seeds,
    basket: [],
    nutritionDrinksOwned: 0,
    protectionUntil: null,
    protectionLabel: null,
    lastPracticedAt: nowMs,
    recoveryKeystrokes: 0,
    streakDays: 0,
    lastStreakDate: null,
    totalKeystrokes: 0,
    dailyLogs: {},
    encyclopedia,
    recordings: [],
    rhythmHistory: [],
    mascotExp: 0,
    lastDailyBonusDate: null,
    unlockedDestinations: ['japan'],
    currentDestination: 'japan',
    bounceHighScore: 0,
    coinJumpHighScore: 0,
    marioClearedStage: 0,
    marioClearedCodes: [],
    unlockedEggSlots: 1,
    eggs: [createFreshEgg(0, nowMs), createFreshEgg(1, nowMs), createFreshEgg(2, nowMs)],
    spirits: {},
    roomSpirits: [],
    ownedHouseItems: ['wp_forest', 'fl_wood', 'fn_plant', 'fn_stool'],
    ownedOutfits: [...STARTER_OUTFIT_IDS],
    roomLevel: 1,
    roomConfig: {
      wallpaperId: 'wp_forest',
      floorId: 'fl_wood',
      slots: ['fn_plant', 'fn_stool', null, null, null, null, null, null, null, null, null, null],
    },
    pinomaruOutfit: {
      hatId: null,
      faceId: null,
      bodyId: null,
    },
    pinomaruFriendship: 0,
    foods: {
      food_cookie: 3,
      food_pancake: 2,
      food_shortcake: 1,
    },
    gachaTickets: 3, // Welcome bonus tickets so players can try gacha right away!
    ticketMilestoneDate: null,
    ticketMilestonesClaimed: [],
    dailyCoinGachaDate: null,
    dailyCoinGachaPulls: 0,
    shinyBoostActive: false,
  };
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      seeds: { ...base.seeds, ...(parsed.seeds || {}) },
      encyclopedia: { ...base.encyclopedia, ...(parsed.encyclopedia || {}) },
      plots:
        parsed.plots && parsed.plots.length === MAX_PLOTS
          ? parsed.plots.map((p, idx) => ({
              ...base.plots[idx],
              ...p,
              premiumPoints: typeof p.premiumPoints === 'number' ? p.premiumPoints : 0,
            }))
          : base.plots,
      dailyLogs: parsed.dailyLogs || {},
      basket: Array.isArray(parsed.basket)
        ? parsed.basket.map((item) => ({
            ...item,
            premiumTier: (item.premiumTier ?? 0) as PremiumTier,
          }))
        : [],
      recordings: Array.isArray(parsed.recordings) ? parsed.recordings : [],
      rhythmHistory: Array.isArray(parsed.rhythmHistory) ? parsed.rhythmHistory : [],
      mascotExp: typeof parsed.mascotExp === 'number' ? parsed.mascotExp : 0,
      lastDailyBonusDate: parsed.lastDailyBonusDate ?? null,
      unlockedDestinations:
        Array.isArray(parsed.unlockedDestinations) && parsed.unlockedDestinations.length > 0
          ? parsed.unlockedDestinations
          : ['japan'],
      currentDestination: parsed.currentDestination || 'japan',
      bounceHighScore: typeof parsed.bounceHighScore === 'number' ? parsed.bounceHighScore : 0,
      coinJumpHighScore:
        typeof parsed.coinJumpHighScore === 'number' ? parsed.coinJumpHighScore : 0,
      marioClearedStage:
        typeof parsed.marioClearedStage === 'number' ? parsed.marioClearedStage : 0,
      marioClearedCodes: Array.isArray(parsed.marioClearedCodes)
        ? parsed.marioClearedCodes
        : [],
      unlockedEggSlots:
        typeof parsed.unlockedEggSlots === 'number'
          ? Math.max(1, Math.min(3, parsed.unlockedEggSlots))
          : base.unlockedEggSlots,
      eggs:
        Array.isArray(parsed.eggs) && parsed.eggs.length === 3
          ? parsed.eggs
          : base.eggs,
      spirits: parsed.spirits && typeof parsed.spirits === 'object' ? parsed.spirits : {},
      roomSpirits: Array.isArray(parsed.roomSpirits) ? parsed.roomSpirits.slice(0, 5) : [],
      ownedHouseItems:
        Array.isArray(parsed.ownedHouseItems) && parsed.ownedHouseItems.length > 0
          ? parsed.ownedHouseItems
          : base.ownedHouseItems,
      ownedOutfits:
        Array.isArray(parsed.ownedOutfits)
          ? Array.from(new Set([...STARTER_OUTFIT_IDS, ...parsed.ownedOutfits]))
          : base.ownedOutfits,
      roomLevel:
        typeof parsed.roomLevel === 'number'
          ? Math.max(1, Math.min(5, parsed.roomLevel))
          : 1,
      roomConfig: parsed.roomConfig
        ? {
            wallpaperId: parsed.roomConfig.wallpaperId || 'wp_forest',
            floorId: parsed.roomConfig.floorId || 'fl_wood',
            slots: Array.from({ length: 12 }, (_, idx) => parsed.roomConfig?.slots?.[idx] ?? null),
          }
        : base.roomConfig,
      pinomaruOutfit: parsed.pinomaruOutfit
        ? {
            hatId: parsed.pinomaruOutfit.hatId ?? null,
            faceId: parsed.pinomaruOutfit.faceId ?? null,
            bodyId: parsed.pinomaruOutfit.bodyId ?? null,
          }
        : base.pinomaruOutfit,
      pinomaruFriendship:
        typeof parsed.pinomaruFriendship === 'number' ? parsed.pinomaruFriendship : 0,
      foods:
        parsed.foods && typeof parsed.foods === 'object'
          ? parsed.foods
          : base.foods,
      gachaTickets:
        typeof parsed.gachaTickets === 'number' ? parsed.gachaTickets : base.gachaTickets,
      ticketMilestoneDate: parsed.ticketMilestoneDate ?? null,
      ticketMilestonesClaimed: Array.isArray(parsed.ticketMilestonesClaimed)
        ? parsed.ticketMilestonesClaimed
        : [],
      dailyCoinGachaDate: parsed.dailyCoinGachaDate ?? null,
      dailyCoinGachaPulls:
        typeof parsed.dailyCoinGachaPulls === 'number' ? parsed.dailyCoinGachaPulls : 0,
      shinyBoostActive: Boolean(parsed.shinyBoostActive),
    };
  } catch {
    return createInitialState();
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Computes farm health status based on hours elapsed since lastPracticedAt.
 * If protectionUntil is in the future, the farm stays healthy.
 */
export function getFarmHealthStatus(
  lastPracticedAt: number,
  protectionUntil: number | null,
  nowMs: number
): { status: HealthStatus; hoursElapsed: number; isProtected: boolean } {
  if (protectionUntil && nowMs < protectionUntil) {
    return { status: 'healthy', hoursElapsed: 0, isProtected: true };
  }

  const elapsedMs = Math.max(0, nowMs - lastPracticedAt);
  const hoursElapsed = elapsedMs / (1000 * 60 * 60);

  if (hoursElapsed > 72) {
    return { status: 'withered', hoursElapsed, isProtected: false };
  }
  if (hoursElapsed >= 48) {
    return { status: 'wilted', hoursElapsed, isProtected: false };
  }
  if (hoursElapsed >= 24) {
    return { status: 'dry', hoursElapsed, isProtected: false };
  }
  return { status: 'healthy', hoursElapsed, isProtected: false };
}

export function downgradeQualityRank(rank: QualityRank): QualityRank {
  const idx = QUALITY_ORDER.indexOf(rank);
  if (idx <= 0) return 'normal';
  return QUALITY_ORDER[idx - 1];
}

export function getBetterQualityRank(
  a: QualityRank | null,
  b: QualityRank
): QualityRank {
  if (!a) return b;
  return QUALITY_ORDER.indexOf(b) > QUALITY_ORDER.indexOf(a) ? b : a;
}

/**
 * Deterministic daily booming crops (1 to 2 crops at x1.5 price).
 */
export function getDailyBoomingCrops(dateKey: string): CropId[] {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  const count = (unsigned % 2) + 1; // 1 or 2 booming crops
  const idx1 = unsigned % CROPS.length;
  if (count === 1) {
    return [CROPS[idx1].id];
  }
  const idx2 = (idx1 + 1 + ((unsigned >>> 4) % (CROPS.length - 1))) % CROPS.length;
  return [CROPS[idx1].id, CROPS[idx2].id];
}

export function getSellPrice(
  cropId: CropId,
  quality: QualityRank,
  boomingCrops: CropId[],
  premiumTier: PremiumTier = 0,
  worldSellMult = 1.0
): { price: number; isBooming: boolean; premiumMultiplier: number } {
  const crop = CROP_MAP[cropId];
  const qualityMult = QUALITY_MAP[quality].multiplier;
  const premiumMult = PREMIUM_TIERS[premiumTier]?.multiplier ?? 1.0;
  const isBooming = boomingCrops.includes(cropId);
  const marketMult = isBooming ? 1.5 : 1.0;
  return {
    price: Math.round(crop.basePrice * qualityMult * premiumMult * marketMult * worldSellMult),
    isBooming,
    premiumMultiplier: premiumMult,
  };
}

/**
 * Updates streak days when practicing on a given dateKey.
 */
export function computeUpdatedStreak(
  currentStreak: number,
  lastStreakDate: string | null,
  todayKey: string,
  nowDate: Date
): { streakDays: number; lastStreakDate: string } {
  if (lastStreakDate === todayKey) {
    return { streakDays: Math.max(1, currentStreak), lastStreakDate: todayKey };
  }
  if (!lastStreakDate) {
    return { streakDays: 1, lastStreakDate: todayKey };
  }
  const yesterday = new Date(nowDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  if (lastStreakDate === yesterdayKey) {
    return { streakDays: currentStreak + 1, lastStreakDate: todayKey };
  }
  return { streakDays: 1, lastStreakDate: todayKey };
}
