export type CropId =
  | 'radish'
  | 'komatsuna'
  | 'mini_tomato'
  | 'strawberry'
  | 'corn'
  | 'melon'
  | 'golden_pumpkin';

export type QualityRank = 'normal' | 'good' | 'premium' | 'master';

export type PremiumTier = 0 | 1 | 2 | 3 | 4;

export interface PremiumTierInfo {
  tier: PremiumTier;
  label: string;
  requiredPoints: number; // extra points after 100% growth
  multiplier: number;
  badgeClass: string;
}

export type HealthStatus = 'healthy' | 'dry' | 'wilted' | 'withered';

export type SkyPhase = 'morning' | 'day' | 'sunset' | 'dusk' | 'night';

export type TabId = 'house' | 'spirits' | 'gacha' | 'deco' | 'game' | 'log';

export interface SoundEgg {
  slotIndex: number;
  progress: number;
  requiredPoints: number;
  highNotes: number;
  lowNotes: number;
  chordNotes: number;
  expressiveSum: number;
  sampleCount: number;
  startedAt: number;
}

export interface OwnedSpirit {
  speciesId: string;
  nickname: string;
  stars: number; // 1..5
  friendship: number; // 0..1000 (Lv.1..10)
  isShiny: boolean;
  hatchedAt: number;
}

export interface RoomConfig {
  wallpaperId: string;
  floorId: string;
  slots: Array<string | null>; // up to 12 furniture slots depending on roomLevel
}

export interface PinomaruOutfit {
  hatId: string | null;
  faceId: string | null;
  bodyId: string | null;
}

export type DestinationId =
  | 'japan'
  | 'seoul'
  | 'sydney'
  | 'vienna'
  | 'bonn'
  | 'warsaw'
  | 'paris'
  | 'london'
  | 'cairo'
  | 'newyork'
  | 'rio'
  | 'space';

export interface CropDefinition {
  id: CropId;
  name: string;
  requiredPoints: number;
  basePrice: number;
  seedPrice: number;
  description: string;
  accentColor: string;
}

export interface QualityInfo {
  rank: QualityRank;
  label: string;
  multiplier: number;
  minScore: number;
  badgeClass: string;
}

export interface PlotState {
  index: number;
  cropId: CropId | null;
  growthPoints: number;
  premiumPoints: number; // extra points earned after 100% growth (0..1100)
  hasCompost: boolean; // +10% growth for next crop after clearing withered crop
  hasNutritionDrink: boolean; // x1.5 growth until harvest
  witherPenalty: boolean; // dropped 1 quality rank if it was wilted
  plantedAt: number | null;
}

export interface HarvestedItem {
  id: string;
  cropId: CropId;
  quality: QualityRank;
  premiumTier: PremiumTier;
  harvestedAt: number;
}

export interface NoteRecord {
  note: number; // 21-108 (MIDI note)
  velocity: number; // 1-127
  timestamp: number; // ms epoch
  releasedAt?: number;
  hadOverlap: boolean; // simultaneous chord or legato overlap
}

export interface PedalRecord {
  value: number; // 0-127
  pressed: boolean; // value >= 64
  timestamp: number;
}

export interface ExpressivenessBreakdown {
  total: number; // 0-100
  dynamics: number; // 0-40
  handBalance: number; // 0-25
  chordLegato: number; // 0-20
  pedal: number; // 0-15
  rank: QualityRank;
  sampleCount: number;
}

export interface DailyPracticeLog {
  date: string; // YYYY-MM-DD
  keystrokes: number;
  pointsEarned: number;
  bestExpressiveness: number;
  practiceSeconds?: number; // accumulated real-time practice duration in seconds
}

export interface EncyclopediaEntry {
  cropId: CropId;
  harvestCount: number;
  bestQuality: QualityRank | null;
}

export interface RecordedMidiEvent {
  offsetMs: number;
  type: 'noteOn' | 'noteOff' | 'damper';
  note?: number;
  velocity?: number;
  value?: number;
  pressed?: boolean;
}

export interface PracticeRecording {
  id: string;
  title: string;
  recordedAt: number;
  durationMs: number;
  noteCount: number;
  expressivenessScore: number;
  qualityRank: QualityRank;
  events: RecordedMidiEvent[];
}

export type RhythmJudgment = 'perfect' | 'good' | 'early' | 'late';

export interface RhythmHit {
  deltaMs: number; // negative = early, positive = late
  judgment: RhythmJudgment;
  timestamp: number;
}

export interface MetronomeSessionResult {
  id: string;
  recordedAt: number;
  bpm: number;
  beatsPerMeasure: number;
  subdivision: number;
  totalHits: number;
  perfectCount: number;
  goodCount: number;
  earlyCount: number;
  lateCount: number;
  maxCombo: number;
  avgDeltaMs: number; // signed average (- = rushing, + = dragging)
  avgAbsErrorMs: number;
  score: number; // 0-100
  grade: 'S' | 'A' | 'B' | 'C';
  tendencyLabel: string;
  recentDeltas: number[]; // last ~32 hits for mini chart
}

export type OutputTarget = 'piano' | 'speaker';

export interface GameState {
  coins: number;
  unlockedPlots: number; // 2 to 9
  plots: PlotState[];
  seeds: Record<CropId, number>;
  basket: HarvestedItem[];
  nutritionDrinksOwned: number;
  protectionUntil: number | null; // epoch ms for sprinkler/greenhouse
  protectionLabel: string | null;
  lastPracticedAt: number; // epoch ms
  recoveryKeystrokes: number; // 0-100 needed when dry or wilted
  streakDays: number;
  lastStreakDate: string | null; // YYYY-MM-DD
  totalKeystrokes: number;
  dailyLogs: Record<string, DailyPracticeLog>;
  encyclopedia: Record<CropId, EncyclopediaEntry>;
  recordings: PracticeRecording[];
  rhythmHistory: MetronomeSessionResult[];
  mascotExp: number;
  lastDailyBonusDate: string | null;
  unlockedDestinations: DestinationId[];
  currentDestination: DestinationId;
  bounceHighScore: number;
  coinJumpHighScore: number;
  marioClearedStage: number; // 0..15 total cleared count
  marioClearedCodes: string[]; // e.g. ['1-1', '1-5', '3-5']
  // ---- New House & Sound Spirits Collection (migrated safely from old saves) ----
  unlockedEggSlots: number; // 1..3
  eggs: SoundEgg[];
  spirits: Record<string, OwnedSpirit>;
  roomSpirits: string[]; // up to 5 speciesIds displayed in the room
  ownedHouseItems: string[]; // wallpaper, floor, furniture IDs
  ownedOutfits: string[]; // pinomaru outfit IDs
  roomLevel: number; // 1..5 (4 / 6 / 8 / 10 / 12 furniture slots)
  roomConfig: RoomConfig;
  pinomaruOutfit: PinomaruOutfit;
  pinomaruFriendship: number; // 0..1000
  foods: Record<string, number>;
  gachaTickets: number;
  ticketMilestoneDate: string | null;
  ticketMilestonesClaimed: number[]; // e.g. [500, 1000]
  dailyCoinGachaDate: string | null;
  dailyCoinGachaPulls: number; // max 10 coin pulls per day (tickets are unlimited!)
  shinyBoostActive: boolean; // Kirakira Powder boosts next egg hatch Shiny & SR/UR odds
}

export type MidiEvent =
  | { type: 'noteOn'; note: number; velocity: number; timestamp: number; bleTimestamp: number }
  | { type: 'noteOff'; note: number; velocity: number; timestamp: number; bleTimestamp: number }
  | { type: 'damper'; value: number; pressed: boolean; timestamp: number; bleTimestamp: number };

export interface FloatingParticle {
  id: string;
  kind: 'note' | 'droplet' | 'sparkle' | 'zzz';
  x: number; // percentage 10-90
  label?: string;
  color?: string;
}
