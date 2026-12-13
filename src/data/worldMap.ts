import { DestinationId } from '../types/game';

export type BonusType = 'growth' | 'sell' | 'exp';

export interface WorldDestination {
  id: DestinationId;
  order: number;
  name: string;
  country: string;
  flag: string;
  cost: number;
  x: number; // SVG 420x230 coordinate
  y: number;
  souvenirName: string;
  souvenirEmoji: string;
  bonusType: BonusType;
  bonusValue: number; // e.g., 0.05 = +5%
  bonusLabel: string;
  travelExpReward: number;
  postcardNote: string;
}

export const WORLD_DESTINATIONS: WorldDestination[] = [
  {
    id: 'japan',
    order: 1,
    name: 'ふるさと農園',
    country: '日本',
    flag: '🇯🇵',
    cost: 0,
    x: 356,
    y: 96,
    souvenirName: 'はじまりの楽譜ノート',
    souvenirEmoji: '📒',
    bonusType: 'growth',
    bonusValue: 0,
    bonusLabel: '旅のスタート地点',
    travelExpReward: 0,
    postcardNote: 'ここがぼくたちのホーム農園！毎日15分のピアノで世界一周を目指そう🌱',
  },
  {
    id: 'seoul',
    order: 2,
    name: 'ソウル',
    country: '韓国',
    flag: '🇰🇷',
    cost: 500,
    x: 336,
    y: 93,
    souvenirName: '彩り音符チャーム',
    souvenirEmoji: '🎀',
    bonusType: 'growth',
    bonusValue: 0.05,
    bonusLabel: '野菜の成長 +5%',
    travelExpReward: 300,
    postcardNote: '初めての海外旅行！おしゃれなカフェからピアノのジャズが流れてくるよ☕',
  },
  {
    id: 'sydney',
    order: 3,
    name: 'シドニー',
    country: 'オーストラリア',
    flag: '🇦🇺',
    cost: 1500,
    x: 360,
    y: 174,
    souvenirName: 'オペラハウスの貝殻',
    souvenirEmoji: '🐚',
    bonusType: 'sell',
    bonusValue: 0.05,
    bonusLabel: 'マルシェ売値 +5%',
    travelExpReward: 500,
    postcardNote: '白い帆のようなオペラハウス！海風を浴びて開放的な音色で弾きたくなるね🌊',
  },
  {
    id: 'vienna',
    order: 4,
    name: 'ウィーン',
    country: 'オーストリア',
    flag: '🇦🇹',
    cost: 3000,
    x: 224,
    y: 78,
    souvenirName: '音楽の都のメトロノーム',
    souvenirEmoji: '🎼',
    bonusType: 'exp',
    bonusValue: 0.08,
    bonusLabel: 'ピノまるEXP +8%',
    travelExpReward: 800,
    postcardNote: 'モーツァルトやベートーヴェンが歩いた音楽の都！街じゅうがクラシックの香り🎻',
  },
  {
    id: 'bonn',
    order: 5,
    name: 'ボン',
    country: 'ドイツ',
    flag: '🇩🇪',
    cost: 5500,
    x: 210,
    y: 71,
    souvenirName: '情熱のミニグランドピアノ',
    souvenirEmoji: '🎹',
    bonusType: 'growth',
    bonusValue: 0.08,
    bonusLabel: '野菜の成長 +8%',
    travelExpReward: 1100,
    postcardNote: 'ベートーヴェンの生まれた街！力強いフォルテシモで農園の野菜も元気に育つよ！',
  },
  {
    id: 'warsaw',
    order: 6,
    name: 'ワルシャワ',
    country: 'ポーランド',
    flag: '🇵🇱',
    cost: 9000,
    x: 235,
    y: 67,
    souvenirName: 'ショパンの薔薇しおり',
    souvenirEmoji: '🌹',
    bonusType: 'exp',
    bonusValue: 0.1,
    bonusLabel: 'ピノまるEXP +10%',
    travelExpReward: 1500,
    postcardNote: 'ピアノの詩人ショパンの故郷。公園のベンチに座るとノクターンが聴こえてくるんだ♪',
  },
  {
    id: 'paris',
    order: 7,
    name: 'パリ',
    country: 'フランス',
    flag: '🇫🇷',
    cost: 14000,
    x: 198,
    y: 78,
    souvenirName: 'マルシェの銀のトレイ',
    souvenirEmoji: '🥐',
    bonusType: 'sell',
    bonusValue: 0.1,
    bonusLabel: 'マルシェ売値 +10%',
    travelExpReward: 2000,
    postcardNote: 'ドビュッシーの「月の光」と本場マルシェの街！うちのプレミアム野菜が大人気だよ✨',
  },
  {
    id: 'london',
    order: 8,
    name: 'ロンドン',
    country: 'イギリス',
    flag: '🇬🇧',
    cost: 22000,
    x: 188,
    y: 65,
    souvenirName: 'ロイヤルティーポット',
    souvenirEmoji: '🫖',
    bonusType: 'growth',
    bonusValue: 0.1,
    bonusLabel: '野菜の成長 +10%',
    travelExpReward: 2600,
    postcardNote: '練習の合間に優雅なアフタヌーンティー♪ 歴史あるホールの響きにうっとり。',
  },
  {
    id: 'cairo',
    order: 9,
    name: 'カイロ',
    country: 'エジプト',
    flag: '🇪🇬',
    cost: 32000,
    x: 244,
    y: 112,
    souvenirName: '黄金ピラミッドの砂時計',
    souvenirEmoji: '⏳',
    bonusType: 'sell',
    bonusValue: 0.12,
    bonusLabel: 'マルシェ売値 +12%',
    travelExpReward: 3400,
    postcardNote: '満天の星空とピラミッド！太陽パワーが世界一強い砂漠でカボチャが黄金に輝くよ☀️',
  },
  {
    id: 'newyork',
    order: 10,
    name: 'ニューヨーク',
    country: 'アメリカ',
    flag: '🇺🇸',
    cost: 48000,
    x: 108,
    y: 86,
    souvenirName: 'カーネギーの金のチケット',
    souvenirEmoji: '🎷',
    bonusType: 'exp',
    bonusValue: 0.15,
    bonusLabel: 'ピノまるEXP +15%',
    travelExpReward: 4500,
    postcardNote: '憧れのカーネギーホールとジャズの聖地！スウィングするリズムが止まらない♪',
  },
  {
    id: 'rio',
    order: 11,
    name: 'リオデジャネイロ',
    country: 'ブラジル',
    flag: '🇧🇷',
    cost: 70000,
    x: 146,
    y: 162,
    souvenirName: 'カーニバルのマラカス',
    souvenirEmoji: '🌴',
    bonusType: 'growth',
    bonusValue: 0.15,
    bonusLabel: '野菜の成長 +15%',
    travelExpReward: 6000,
    postcardNote: 'サンバとボサノバの太陽の国！陽気なリズムで畑のお野菜も踊り出しそう！',
  },
  {
    id: 'space',
    order: 12,
    name: 'ピアノの星（宇宙）',
    country: '宇宙ステーション',
    flag: '🌌',
    cost: 120000,
    x: 382,
    y: 28,
    souvenirName: '銀河のクリスタル鍵盤',
    souvenirEmoji: '🛸',
    bonusType: 'sell',
    bonusValue: 0.25,
    bonusLabel: 'マルシェ売値 +25%',
    travelExpReward: 12000,
    postcardNote: 'ついに世界を飛び出して宇宙へ！青い地球を見ながら弾くピアノは一生の宝物だね✨',
  },
];

export const DESTINATION_MAP: Record<DestinationId, WorldDestination> =
  WORLD_DESTINATIONS.reduce(
    (acc, d) => {
      acc[d.id] = d;
      return acc;
    },
    {} as Record<DestinationId, WorldDestination>
  );

export interface WorldBonuses {
  growthMult: number;
  sellMult: number;
  expMult: number;
  growthPct: number;
  sellPct: number;
  expPct: number;
}

export function getWorldBonuses(unlockedIds: DestinationId[]): WorldBonuses {
  let growthBonus = 0;
  let sellBonus = 0;
  let expBonus = 0;

  for (const id of unlockedIds) {
    const dest = DESTINATION_MAP[id];
    if (!dest) continue;
    if (dest.bonusType === 'growth') growthBonus += dest.bonusValue;
    else if (dest.bonusType === 'sell') sellBonus += dest.bonusValue;
    else if (dest.bonusType === 'exp') expBonus += dest.bonusValue;
  }

  return {
    growthMult: 1 + growthBonus,
    sellMult: 1 + sellBonus,
    expMult: 1 + expBonus,
    growthPct: Math.round(growthBonus * 100),
    sellPct: Math.round(sellBonus * 100),
    expPct: Math.round(expBonus * 100),
  };
}
