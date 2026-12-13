import { HealthStatus, QualityRank, SkyPhase } from '../types/game';

export const MAX_MASCOT_LEVEL = 100;
export const MAX_MASCOT_EXP = 500_000; // ~15 min/day (1,350-1,500 EXP/day) x 365 days

export interface MascotStage {
  stage: number; // 1..8
  minLevel: number;
  name: string;
  title: string;
  description: string;
  badgeColor: string;
}

export const MASCOT_STAGES: MascotStage[] = [
  {
    stage: 1,
    minLevel: 1,
    name: 'タネもちピノまる',
    title: 'かけだし農園主',
    description: '頭に小さな双葉が生えた、もちもちの農園見習い。ピアノの音色がだいすき！',
    badgeColor: 'bg-lime-100 text-lime-800 border-lime-300',
  },
  {
    stage: 2,
    minLevel: 10,
    name: 'むぎわらピノまる',
    title: 'ひよっこファーマー',
    description: 'お気に入りの麦わら帽子と赤いスカーフをゲット！畑仕事が楽しくなってきたよ。',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    stage: 3,
    minLevel: 25,
    name: 'おんぷ農夫ピノまる',
    title: 'リズム栽培マスター',
    description: 'デニムのオーバーオールと音符バッジで気合十分！じょうろで音の水やりが得意。',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    stage: 4,
    minLevel: 40,
    name: '楽団長ピノまる',
    title: '鍵盤マフラーの指揮者',
    description: '鍵盤柄マフラーとベレー帽がトレードマーク。毎日の練習で農園にハーモニーが響く！',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
  {
    stage: 5,
    minLevel: 55,
    name: 'ハーベスト王ピノまる',
    title: '大収穫の達人',
    description: 'フリルエプロンと黄金の収穫バスケット！極上野菜を次々と生み出す名オーナー。',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  {
    stage: 6,
    minLevel: 70,
    name: '星空マエストロ',
    title: '夜空も奏でる巨匠',
    description: '星くずケープと羽根つきシルクハットをまとい、豊かな表現力で農園を輝かせる。',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  {
    stage: 7,
    minLevel: 85,
    name: '太陽のグランドマエストロ',
    title: '黄金の鍵盤の賢者',
    description: '黄金の葉っぱ王冠と燕尾服！1年間の努力がまぶしいオーラになってあふれる姿。',
    badgeColor: 'bg-orange-100 text-orange-900 border-orange-400',
  },
  {
    stage: 8,
    minLevel: 100,
    name: '伝説のピアノ農園神',
    title: '最強の音楽農園マスター',
    description: '365日の積み重ねが奇跡を生んだ最強形態！虹の羽根と音符の後光が輝く伝説の存在。',
    badgeColor: 'bg-gradient-to-r from-amber-200 via-yellow-200 to-rose-200 text-amber-950 border-amber-400',
  },
];

/**
 * Total cumulative EXP needed to reach `level` (1..100).
 * Smooth power curve: Lv.2 at ~635 EXP (first day!), Lv.100 at 500,000 EXP (~1 year at 15 min/day).
 */
export function getTotalExpForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level >= MAX_MASCOT_LEVEL) return MAX_MASCOT_EXP;
  return Math.round(MAX_MASCOT_EXP * Math.pow((level - 1) / (MAX_MASCOT_LEVEL - 1), 1.45));
}

export interface MascotProgressInfo {
  level: number;
  isMaxLevel: boolean;
  totalExp: number;
  currentLevelExp: number;
  nextLevelRequiredExp: number;
  progressRatio: number; // 0..1
  stage: MascotStage;
  nextStage: MascotStage | null;
  levelsToNextStage: number;
}

export function getMascotProgress(totalExp: number): MascotProgressInfo {
  const safeExp = Math.max(0, Math.floor(totalExp));

  let level = 1;
  for (let lv = 2; lv <= MAX_MASCOT_LEVEL; lv++) {
    if (safeExp >= getTotalExpForLevel(lv)) {
      level = lv;
    } else {
      break;
    }
  }

  const isMaxLevel = level >= MAX_MASCOT_LEVEL;
  const baseExp = getTotalExpForLevel(level);
  const nextExp = isMaxLevel ? baseExp : getTotalExpForLevel(level + 1);
  const currentLevelExp = safeExp - baseExp;
  const nextLevelRequiredExp = Math.max(1, nextExp - baseExp);
  const progressRatio = isMaxLevel ? 1 : Math.min(1, currentLevelExp / nextLevelRequiredExp);

  let stage = MASCOT_STAGES[0];
  let nextStage: MascotStage | null = null;
  for (let i = 0; i < MASCOT_STAGES.length; i++) {
    if (level >= MASCOT_STAGES[i].minLevel) {
      stage = MASCOT_STAGES[i];
      nextStage = MASCOT_STAGES[i + 1] ?? null;
    }
  }

  const levelsToNextStage = nextStage ? Math.max(0, nextStage.minLevel - level) : 0;

  return {
    level,
    isMaxLevel,
    totalExp: safeExp,
    currentLevelExp,
    nextLevelRequiredExp,
    progressRatio,
    stage,
    nextStage,
    levelsToNextStage,
  };
}

export function getExpMultiplierForQuality(rank: QualityRank): number {
  switch (rank) {
    case 'master':
      return 1.5;
    case 'premium':
      return 1.25;
    case 'good':
      return 1.1;
    default:
      return 1.0;
  }
}

const TAP_QUOTES = [
  'えへへ♪ きょうもいっしょに弾こうね！',
  '1日15分のコツコツが、いちばんの魔法だよ🌱',
  'ゆっくり弾くのも立派な練習だよ〜！',
  '強弱をつけると、お野菜がもっと甘くなるんだって！',
  'なでてくれてありがとう♪ やる気アップ！',
  '両手で弾くと、ぼくもノリノリになっちゃう🎹',
  'ペダルをふむと、農園にやさしい風がふくよ〜',
  '1年後の最強のぼく、たのしみにしててね✨',
];

export function getMascotSpeech(params: {
  skyPhase: SkyPhase;
  health: HealthStatus;
  qualityRank: QualityRank;
  isMaxLevel: boolean;
  tapSeed: number;
  justTapped: boolean;
}): string {
  const { skyPhase, health, qualityRank, isMaxLevel, tapSeed, justTapped } = params;

  if (justTapped) {
    return TAP_QUOTES[tapSeed % TAP_QUOTES.length];
  }
  if (skyPhase === 'night') {
    return 'すやすや…明日の朝6時からまたいっしょに弾こうね…Zzz';
  }
  if (health === 'withered') {
    return 'うぅっ、枯れちゃった…でも抜くと「たい肥」になるから大丈夫だよ！';
  }
  if (health === 'wilted') {
    return 'あわわ！お野菜がしおれそう！100打鍵で元気にしてあげよう💧';
  }
  if (health === 'dry') {
    return '土がかわいてきたよ〜。100打鍵弾いてお水をあげよう！';
  }
  if (isMaxLevel) {
    return 'ついに最強レベル達成！きみの毎日の音楽が伝説をつくったよ✨';
  }
  if (qualityRank === 'master') {
    return 'わぁ〜っ！『極』の表現力！！お野菜もぼくもキラキラだよ✨';
  }
  if (qualityRank === 'premium') {
    return 'すごいすごい！『特選』の音色だよ♪ その調子！';
  }
  if (skyPhase === 'morning') {
    return 'おはよう！太陽パワー2.0倍の朝練チャンスだよ☀️';
  }
  if (skyPhase === 'sunset' || skyPhase === 'dusk') {
    return '夕暮れピアノもすてきだね♪ 21時までにひと練習しよう！';
  }
  return '鍵盤を弾くと、お野菜といっしょにぼくもぐんぐん育つよ🎹';
}
