import { CropDefinition, CropId, QualityInfo, QualityRank } from '../types/game';

export const CROPS: CropDefinition[] = [
  {
    id: 'radish',
    name: 'ラディッシュ',
    requiredPoints: 300,
    basePrice: 120,
    seedPrice: 40,
    description: 'すぐに育つ赤くてかわいい二十日大根。毎日のウォーミングアップにぴったり！',
    accentColor: '#e11d48',
  },
  {
    id: 'komatsuna',
    name: '小松菜',
    requiredPoints: 450,
    basePrice: 180,
    seedPrice: 60,
    description: 'みずみずしい葉っぱがぐんぐん伸びる。安定したリズム練習でシャキシャキに。',
    accentColor: '#16a34a',
  },
  {
    id: 'mini_tomato',
    name: 'ミニトマト',
    requiredPoints: 1200,
    basePrice: 600,
    seedPrice: 180,
    description: '太陽の恵みをたっぷり浴びて真っ赤に実る。強弱をつけると甘みがアップ！',
    accentColor: '#ef4444',
  },
  {
    id: 'strawberry',
    name: 'いちご',
    requiredPoints: 2000,
    basePrice: 1100,
    seedPrice: 320,
    description: 'やさしいレガートとペダルで甘酸っぱく育つ、みんな大好きないちご。',
    accentColor: '#f43f5e',
  },
  {
    id: 'corn',
    name: 'とうもろこし',
    requiredPoints: 3500,
    basePrice: 2000,
    seedPrice: 550,
    description: '両手のハーモニーで粒がぎっしり詰まる、夏の農園の主役。',
    accentColor: '#eab308',
  },
  {
    id: 'melon',
    name: 'マスクメロン',
    requiredPoints: 8000,
    basePrice: 5500,
    seedPrice: 1500,
    description: 'じっくり練習を重ねて網目が美しく刻まれる高級メロン。',
    accentColor: '#22c55e',
  },
  {
    id: 'golden_pumpkin',
    name: '黄金カボチャ',
    requiredPoints: 12000,
    basePrice: 9000,
    seedPrice: 2500,
    description: 'たゆまぬ日々の練習が生み出す伝説の黄金カボチャ。極品質なら大金持ち！',
    accentColor: '#f59e0b',
  },
];

export const CROP_MAP: Record<CropId, CropDefinition> = CROPS.reduce(
  (acc, crop) => {
    acc[crop.id] = crop;
    return acc;
  },
  {} as Record<CropId, CropDefinition>
);

export const QUALITY_LIST: QualityInfo[] = [
  {
    rank: 'normal',
    label: '並',
    multiplier: 1.0,
    minScore: 0,
    badgeClass: 'bg-stone-200 text-stone-700 border-stone-300',
  },
  {
    rank: 'good',
    label: '上',
    multiplier: 1.3,
    minScore: 40,
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    rank: 'premium',
    label: '特選',
    multiplier: 1.8,
    minScore: 65,
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    rank: 'master',
    label: '極',
    multiplier: 2.5,
    minScore: 85,
    badgeClass: 'bg-amber-200 text-amber-900 border-amber-400',
  },
];

export const QUALITY_MAP: Record<QualityRank, QualityInfo> = QUALITY_LIST.reduce(
  (acc, q) => {
    acc[q.rank] = q;
    return acc;
  },
  {} as Record<QualityRank, QualityInfo>
);

export const QUALITY_ORDER: QualityRank[] = ['normal', 'good', 'premium', 'master'];

export const MAX_PLOTS = 9;

// Price to unlock plot #3 .. #9 (index 0 = unlocking 3rd plot)
export const PLOT_EXPANSION_PRICES = [300, 600, 1200, 2200, 3800, 6000, 9000];

export const SHOP_ITEMS = {
  sprinkler: {
    id: 'sprinkler',
    name: '自動スプリンクラー',
    description: '今から24時間、練習できなくても畑が乾きません。',
    price: 250,
    durationHours: 24,
  },
  greenhouse: {
    id: 'greenhouse',
    name: '温室カバー',
    description: '今から3日間（72時間）、畑の枯れを完全に防ぎます。',
    price: 650,
    durationHours: 72,
  },
  nutritionDrink: {
    id: 'nutritionDrink',
    name: '栄養ドリンク',
    description: '好きな野菜に使うと、次の収穫まで成長速度が1.5倍になります。',
    price: 300,
  },
} as const;
