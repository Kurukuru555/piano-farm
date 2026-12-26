import { SpiritRarity } from './spiritsCatalog';

export type HouseItemCategory = 'wallpaper' | 'floor' | 'furniture';
export type OutfitSlot = 'hat' | 'face' | 'body';

export interface HouseItem {
  id: string;
  name: string;
  category: HouseItemCategory;
  rarity: SpiritRarity;
  emoji: string;
  description: string;
  price: number; // for daily select shop
  minPinomaruLevel?: number; // unlocked as Pinomaru grows!
  // Visual styling for wallpaper / floor
  bgClass?: string;
}

export interface OutfitItem {
  id: string;
  name: string;
  slot: OutfitSlot;
  rarity: SpiritRarity;
  emoji: string;
  description: string;
  price: number;
  minPinomaruLevel?: number; // unlocked as Pinomaru grows!
}

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  friendshipGain: number;
  description: string;
}

export const WALLPAPERS: HouseItem[] = [
  {
    id: 'wp_forest',
    name: 'もりの音楽スタジオ',
    category: 'wallpaper',
    rarity: 'N',
    emoji: '🌿',
    description: '木のぬくもりと緑がいっぱいの基本のお部屋。',
    price: 0,
    bgClass: 'from-amber-100 via-emerald-50 to-lime-100',
  },
  {
    id: 'wp_sky',
    name: 'あおぞらバルコニー',
    category: 'wallpaper',
    rarity: 'N',
    emoji: '☁️',
    description: 'ふわふわの雲が浮かぶ爽やかな青空の壁紙。',
    price: 400,
    bgClass: 'from-sky-200 via-sky-100 to-cyan-50',
  },
  {
    id: 'wp_strawberry',
    name: 'いちごスイーツカフェ',
    category: 'wallpaper',
    rarity: 'R',
    emoji: '🍓',
    description: '甘い香りがしそうなピンクのカフェ風壁紙。',
    price: 700,
    bgClass: 'from-pink-200 via-rose-100 to-amber-50',
  },
  {
    id: 'wp_sunset',
    name: 'ゆうやけテラス',
    category: 'wallpaper',
    rarity: 'R',
    emoji: '🌇',
    description: 'オレンジと紫がとけあうロマンチックな夕空。',
    price: 750,
    bgClass: 'from-indigo-300 via-orange-200 to-amber-100',
  },
  {
    id: 'wp_pastel',
    name: 'ゆめかわパステル',
    category: 'wallpaper',
    rarity: 'SR',
    emoji: '🦄',
    description: 'ラベンダーとミントの夢みたいなパステル空間。',
    price: 1200,
    bgClass: 'from-purple-200 via-pink-100 to-teal-100',
  },
  {
    id: 'wp_concert',
    name: '星空コンサートホール',
    category: 'wallpaper',
    rarity: 'SR',
    emoji: '🌃',
    description: 'きらめく夜空の下で演奏会ができる贅沢なホール。',
    price: 1500,
    bgClass: 'from-slate-900 via-indigo-900 to-purple-900',
  },
  {
    id: 'wp_aquarium',
    name: '深海アクアリウム',
    category: 'wallpaper',
    rarity: 'SR',
    emoji: '🐠',
    description: '青い光の泡がゆらめく幻想的な海のスタジオ。',
    price: 1500,
    bgClass: 'from-cyan-900 via-sky-700 to-teal-500',
  },
  {
    id: 'wp_galaxy',
    name: '銀河ステーション',
    category: 'wallpaper',
    rarity: 'UR',
    emoji: '🌌',
    description: '満天の天の川とオーロラが輝く伝説の宇宙ルーム！',
    price: 3000,
    bgClass: 'from-slate-950 via-purple-950 to-fuchsia-900',
  },
  // ---- Pinomaru Level-Unlocked Special Wallpapers ----
  {
    id: 'wp_sakura_palace',
    name: '🌸 桜舞う音楽庭園 (Lv.40〜)',
    category: 'wallpaper',
    rarity: 'SR',
    emoji: '🌸',
    description: 'Lv.40解放！花びらが舞う春らんまんの演奏庭園。',
    price: 4000,
    minPinomaruLevel: 40,
    bgClass: 'from-pink-200 via-rose-100 to-emerald-50',
  },
  {
    id: 'wp_aurora_castle',
    name: '❄️ オーロラ氷の宮殿 (Lv.60〜)',
    category: 'wallpaper',
    rarity: 'UR',
    emoji: '❄️',
    description: 'Lv.60解放！氷のクリスタルとオーロラが輝く幻想宮殿。',
    price: 8000,
    minPinomaruLevel: 60,
    bgClass: 'from-cyan-950 via-teal-800 to-indigo-900',
  },
  {
    id: 'wp_heaven_symphony',
    name: '👑 天空のシンフォニー殿堂 (Lv.85〜)',
    category: 'wallpaper',
    rarity: 'UR',
    emoji: '🏛️',
    description: 'Lv.85解放！雲の上にそびえる黄金と虹の音楽神殿！',
    price: 15000,
    minPinomaruLevel: 85,
    bgClass: 'from-amber-200 via-sky-200 to-purple-200',
  },
];

export const FLOORS: HouseItem[] = [
  {
    id: 'fl_wood',
    name: 'ナチュラルウッド床',
    category: 'floor',
    rarity: 'N',
    emoji: '🪵',
    description: 'あたたかい木目のフローリング。',
    price: 0,
    bgClass: 'from-amber-200 to-amber-300',
  },
  {
    id: 'fl_grass',
    name: 'ふわふわ芝生マット',
    category: 'floor',
    rarity: 'N',
    emoji: '🍀',
    description: 'ピクニック気分になれるふかふかの緑の芝生。',
    price: 350,
    bgClass: 'from-emerald-300 to-green-400',
  },
  {
    id: 'fl_pink',
    name: 'もこもこピンクラグ',
    category: 'floor',
    rarity: 'R',
    emoji: '🎀',
    description: 'かわいさ満点のふわふわピンクカーペット。',
    price: 650,
    bgClass: 'from-pink-200 to-rose-300',
  },
  {
    id: 'fl_stage',
    name: 'クラシック赤じゅうたん',
    category: 'floor',
    rarity: 'SR',
    emoji: '🎭',
    description: '本格的なコンサートホールの赤い絨毯ステージ。',
    price: 1100,
    bgClass: 'from-rose-700 to-red-900',
  },
  {
    id: 'fl_marble',
    name: 'きらめき大理石',
    category: 'floor',
    rarity: 'SR',
    emoji: '💎',
    description: '上品に光り輝く白と水色の大理石フロア。',
    price: 1300,
    bgClass: 'from-sky-100 to-indigo-200',
  },
  {
    id: 'fl_star',
    name: 'スターライト銀河床',
    category: 'floor',
    rarity: 'UR',
    emoji: '✨',
    description: '星くずがきらめく魔法のステージフロア！',
    price: 2500,
    bgClass: 'from-indigo-800 to-purple-950',
  },
];

export const FURNITURES: HouseItem[] = [
  { id: 'fn_plant', name: 'おんぷ観葉植物', category: 'furniture', rarity: 'N', emoji: '🪴', description: 'お部屋を明るくする元気なグリーン。', price: 250 },
  { id: 'fn_stool', name: 'もこもこクッション', category: 'furniture', rarity: 'N', emoji: '🛋️', description: '精霊たちがくつろげるふかふかソファ。', price: 300 },
  { id: 'fn_lamp', name: 'あったかスタンドライト', category: 'furniture', rarity: 'N', emoji: '🪔', description: 'やさしいオレンジ色の光でお部屋を照らす。', price: 300 },
  { id: 'fn_books', name: '楽譜の本棚', category: 'furniture', rarity: 'N', emoji: '📚', description: 'クラシックからポップスまで楽譜がいっぱい！', price: 320 },
  { id: 'fn_clock', name: 'ハト時計', category: 'furniture', rarity: 'N', emoji: '🕰️', description: '練習時間を教えてくれるかわいい時計。', price: 350 },
  { id: 'fn_tea', name: 'ティーセット', category: 'furniture', rarity: 'N', emoji: '🫖', description: '練習の合間にほっとひと息。', price: 350 },
  { id: 'fn_flower', name: 'チューリップの花びん', category: 'furniture', rarity: 'N', emoji: '🌷', description: '春みたいに明るいお花かざり。', price: 280 },
  { id: 'fn_plush_bear', name: 'くまのぬいぐるみ', category: 'furniture', rarity: 'N', emoji: '🧸', description: '演奏をじっと聴いてくれるお友だち。', price: 350 },
  { id: 'fn_guitar', name: 'アコースティックギター', category: 'furniture', rarity: 'R', emoji: '🎸', description: 'お部屋が一気に音楽スタジオっぽくなる！', price: 600 },
  { id: 'fn_violin', name: 'クラシックバイオリン', category: 'furniture', rarity: 'R', emoji: '🎻', description: '優雅な音が聴こえてきそうな名器。', price: 680 },
  { id: 'fn_record', name: 'レトロレコードプレーヤー', category: 'furniture', rarity: 'R', emoji: '📻', description: 'おしゃれなカフェ気分を演出。', price: 650 },
  { id: 'fn_drum', name: 'キッズドラムセット', category: 'furniture', rarity: 'R', emoji: '🥁', description: 'ピノまるたちとバンドが組める！', price: 720 },
  { id: 'fn_cake_stand', name: 'アフタヌーンティータワー', category: 'furniture', rarity: 'R', emoji: '🧁', description: 'かわいいスイーツが3段ならんだ憧れ家具。', price: 700 },
  { id: 'fn_globe', name: 'アンティーク地球儀', category: 'furniture', rarity: 'R', emoji: '🌍', description: '世界の音楽都市に思いをはせる地球儀。', price: 680 },
  { id: 'fn_piano_upright', name: '木目のアップライトピアノ', category: 'furniture', rarity: 'SR', emoji: '🎹', description: 'あたたかい音色の本格アップライトピアノ。', price: 1200 },
  { id: 'fn_trumpet', name: '黄金のトランペット', category: 'furniture', rarity: 'SR', emoji: '🎺', description: 'ファンファーレが響くピカピカの金管楽器。', price: 1100 },
  { id: 'fn_aquarium', name: 'ミニ熱帯魚すいそう', category: 'furniture', rarity: 'SR', emoji: '🐠', description: 'お魚が音楽に合わせてスイスイ泳ぐよ。', price: 1300 },
  { id: 'fn_telescope', name: '天体ぼうえんきょう', category: 'furniture', rarity: 'SR', emoji: '🔭', description: 'お部屋からキラキラの星を観測できる！', price: 1250 },
  { id: 'fn_christmas_tree', name: 'キラキラ音符ツリー', category: 'furniture', rarity: 'SR', emoji: '🎄', description: 'イルミネーションが輝くゴージャスなツリー。', price: 1350 },
  { id: 'fn_fountain', name: 'クリスタル噴水', category: 'furniture', rarity: 'SR', emoji: '⛲', description: '涼やかな水音が心地いいお庭アイテム。', price: 1400 },
  { id: 'fn_grand_piano', name: 'コンサートグランドピアノ', category: 'furniture', rarity: 'UR', emoji: '🎼', description: '誰もが憧れる黒漆のフルコンサートピアノ！', price: 2800 },
  { id: 'fn_gold_piano', name: '👑 黄金のグランドピアノ', category: 'furniture', rarity: 'UR', emoji: '🏆', description: 'まばゆいオーラを放つ伝説の黄金ピアノ！', price: 3800 },
  { id: 'fn_rainbow_arch', name: '🌈 にじいろ音楽アーチ', category: 'furniture', rarity: 'UR', emoji: '🌈', description: 'くぐると音符がキラキラ舞い上がる魔法のアーチ！', price: 3200 },
  { id: 'fn_chandelier', name: '✨ 星空クリスタルシャンデリア', category: 'furniture', rarity: 'UR', emoji: '💎', description: 'お部屋全体を宮殿のように照らす宝石の灯り！', price: 3500 },
  // ---- Pinomaru Level-Unlocked Special Furniture ----
  { id: 'fn_harp_lv40', name: '🪽 天使のハープ (Lv.40〜)', category: 'furniture', rarity: 'SR', emoji: '🪕', description: 'Lv.40解放！やさしいアルペジオが響く黄金ハープ。', price: 3500, minPinomaruLevel: 40 },
  { id: 'fn_carousel_lv40', name: '🎠 おんぷメリーゴーランド (Lv.40〜)', category: 'furniture', rarity: 'SR', emoji: '🎠', description: 'Lv.40解放！音楽に合わせて回るゆめかわ木馬。', price: 3800, minPinomaruLevel: 40 },
  { id: 'fn_pipe_organ_lv50', name: '⛪ 大聖堂パイプオルガン (Lv.50〜)', category: 'furniture', rarity: 'UR', emoji: '⛪', description: 'Lv.50解放！荘厳な響きを放つ憧れの巨大パイプオルガン！', price: 6000, minPinomaruLevel: 50 },
  { id: 'fn_ferris_lv50', name: '🎡 星空オルゴール観覧車 (Lv.50〜)', category: 'furniture', rarity: 'SR', emoji: '🎡', description: 'Lv.50解放！きらきら光るミニチュア観覧車。', price: 5200, minPinomaruLevel: 50 },
  { id: 'fn_crystal_piano_lv60', name: '💎 クリスタル透明ピアノ (Lv.60〜)', category: 'furniture', rarity: 'UR', emoji: '💠', description: 'Lv.60解放！透き通る宝石でできた伝説のグランドピアノ！', price: 9000, minPinomaruLevel: 60 },
  { id: 'fn_rocket_lv70', name: '🚀 ピノまる音楽ロケット (Lv.70〜)', category: 'furniture', rarity: 'UR', emoji: '🚀', description: 'Lv.70解放！宇宙コンサートへ飛び立つ特製ロケット！', price: 12000, minPinomaruLevel: 70 },
  { id: 'fn_castle_lv85', name: '🏰 夢の音楽お城オブジェ (Lv.85〜)', category: 'furniture', rarity: 'UR', emoji: '🏰', description: 'Lv.85解放！精霊たちが集う黄金のミニチュアキャッスル！', price: 18000, minPinomaruLevel: 85 },
  { id: 'fn_legend_throne_lv100', name: '👑 伝説の音楽神の玉座 (Lv.100〜)', category: 'furniture', rarity: 'UR', emoji: '🗽', description: 'Lv.100到達の証！365日の努力が輝く究極のモニュメント！', price: 30000, minPinomaruLevel: 100 },
];

export const OUTFITS: OutfitItem[] = [
  // Starter Shady Set (dropped by Dopagaki Thief!)
  { id: 'hat_shady_hoodie', name: '不審者パーカー', slot: 'hat', rarity: 'R', emoji: '🧥', description: 'ドパガキどろぼうが落としていった怪しいフード付きパーカー！', price: 0 },
  { id: 'face_shady_sunglass', name: '不審者サングラス', slot: 'face', rarity: 'R', emoji: '🕶️', description: '青と赤に光るドパガキどろぼうとおそろいの怪しいサングラス！', price: 0 },
  { id: 'body_shady_furoshiki', name: '不審者ふろしき', slot: 'body', rarity: 'R', emoji: '🎒', description: '緑の唐草もようの大きなふろしき。中身は音符がいっぱい？', price: 0 },

  // Hat
  { id: 'hat_ribbon', name: 'あかいリボン', slot: 'hat', rarity: 'N', emoji: '🎀', description: 'ちょこんと可愛い赤いリボン。', price: 250 },
  { id: 'hat_beret', name: '音楽家ベレー帽', slot: 'hat', rarity: 'N', emoji: '🎨', description: '芸術家気分になれるおしゃれベレー。', price: 300 },
  { id: 'hat_headphone', name: 'DJヘッドホン', slot: 'hat', rarity: 'R', emoji: '🎧', description: 'リズム感アップしそうなクールなヘッドホン！', price: 600 },
  { id: 'hat_flower', name: 'お花かんむり', slot: 'hat', rarity: 'R', emoji: '💐', description: '森の妖精みたいなお花のかんむり。', price: 650 },
  { id: 'hat_bunny', name: 'ふわふわうさみみ', slot: 'hat', rarity: 'SR', emoji: '🐰', description: 'ピョコンとゆれる大人気のうさみみカチューシャ！', price: 1100 },
  { id: 'hat_tophat', name: '星空シルクハット', slot: 'hat', rarity: 'SR', emoji: '🎩', description: 'マエストロ気分になれる星つきシルクハット。', price: 1200 },
  { id: 'hat_tiara', name: '💎 プリンセスティアラ', slot: 'hat', rarity: 'UR', emoji: '👑', description: '宝石がきらめく憧れのティアラ！', price: 2800 },
  { id: 'hat_halo', name: '✨ 天使の音符リング', slot: 'hat', rarity: 'UR', emoji: '😇', description: '頭の上にキラキラ浮かぶ伝説の光の輪！', price: 3000 },

  // Face
  { id: 'face_glasses', name: 'まるメガネ', slot: 'face', rarity: 'N', emoji: '👓', description: 'ちょっぴり物知りに見える丸メガネ。', price: 250 },
  { id: 'face_blush', name: 'ハートほっぺ', slot: 'face', rarity: 'N', emoji: '🩷', description: 'ぽわっとかわいいハート型チーク。', price: 280 },
  { id: 'face_sunglass', name: 'スターサングラス', slot: 'face', rarity: 'R', emoji: '🕶️', description: 'ロックスター気分になれるサングラス！', price: 580 },
  { id: 'face_star_cheek', name: 'キラキラ星ペイント', slot: 'face', rarity: 'R', emoji: '⭐', description: 'ほっぺにお星さまのフェイスペイント。', price: 620 },
  { id: 'face_note_cheek', name: 'おんぷチーク', slot: 'face', rarity: 'SR', emoji: '🎵', description: '音楽だいすきアピール満点の音符シール！', price: 1050 },
  { id: 'face_sparkle_eye', name: '✨ ゆめかわキラキラ瞳', slot: 'face', rarity: 'UR', emoji: '🌟', description: 'まばゆい星が映り込むアイドル級オーラ！', price: 2600 },

  // Body
  { id: 'body_scarf', name: 'けんばんマフラー', slot: 'body', rarity: 'N', emoji: '🧣', description: '白黒の鍵盤柄がキュートなマフラー。', price: 300 },
  { id: 'body_bowtie', name: '赤い蝶ネクタイ', slot: 'body', rarity: 'N', emoji: '🎀', description: '発表会にぴったりの正装蝶ネクタイ！', price: 300 },
  { id: 'body_apron', name: 'カフェエプロン', slot: 'body', rarity: 'R', emoji: '🍰', description: 'スイーツづくりが似合うフリルエプロン。', price: 620 },
  { id: 'body_cape', name: '星空マント', slot: 'body', rarity: 'SR', emoji: '🧥', description: '夜空をまとったカッコいいマント！', price: 1200 },
  { id: 'body_baton', name: '黄金の指揮棒', slot: 'body', rarity: 'SR', emoji: '🪄', description: '楽団をひきいるキラめく魔法の指揮棒！', price: 1300 },
  { id: 'body_wings', name: '🌈 にじいろ天使の羽根', slot: 'body', rarity: 'UR', emoji: '🦋', description: 'ふわりと輝く伝説のレインボーウィング！', price: 3200 },
  // ---- Pinomaru Level-Unlocked Special Outfits ----
  { id: 'hat_witch_lv40', name: '🧙‍♀️ 音符まほうつかい帽 (Lv.40〜)', slot: 'hat', rarity: 'SR', emoji: '🧙', description: 'Lv.40解放！音の魔法が使えそうなトンガリ帽子。', price: 3500, minPinomaruLevel: 40 },
  { id: 'body_violin_lv50', name: '🎻 黄金バイオリン携行 (Lv.50〜)', slot: 'body', rarity: 'SR', emoji: '🎻', description: 'Lv.50解放！ピノまるが名器を抱えて登場！', price: 5000, minPinomaruLevel: 50 },
  { id: 'hat_unicorn_lv60', name: '🦄 ユニコーンカチューシャ (Lv.60〜)', slot: 'hat', rarity: 'UR', emoji: '🦄', description: 'Lv.60解放！虹色のツノがきらめく夢のコーデ！', price: 8500, minPinomaruLevel: 60 },
  { id: 'face_monocle_lv70', name: '🧐 巨匠のゴールド片眼鏡 (Lv.70〜)', slot: 'face', rarity: 'UR', emoji: '🧐', description: 'Lv.70解放！大作曲家みたいな気品あふれる片眼鏡！', price: 11000, minPinomaruLevel: 70 },
  { id: 'body_galaxy_cape_lv85', name: '🌌 銀河マエストロマント (Lv.85〜)', slot: 'body', rarity: 'UR', emoji: '🌠', description: 'Lv.85解放！流れ星をまとった伝説のステージ衣装！', price: 16000, minPinomaruLevel: 85 },
  { id: 'hat_legend_crown_lv100', name: '🏆 音楽神のプラチナ王冠 (Lv.100〜)', slot: 'hat', rarity: 'UR', emoji: '🏆', description: 'Lv.100到達者だけが手にできる究極の王冠！', price: 25000, minPinomaruLevel: 100 },
];

export const FOODS: FoodItem[] = [
  { id: 'food_cookie', name: 'おんぷクッキー', emoji: '🍪', price: 80, friendshipGain: 8, description: 'サクサク甘い音符のかたちのクッキー。' },
  { id: 'food_pudding', name: 'とろけるプリン', emoji: '🍮', price: 100, friendshipGain: 10, description: 'カラメルたっぷりの王道おやつ。' },
  { id: 'food_pancake', name: 'ふわふわパンケーキ', emoji: '🥞', price: 120, friendshipGain: 12, description: 'メープルシロップが香る朝のごちそう。' },
  { id: 'food_melon_soda', name: 'クリームソーダ', emoji: '🥤', price: 120, friendshipGain: 12, description: 'シュワッと弾けるさくらんぼ付きソーダ。' },
  { id: 'food_omelette', name: 'ふわとろオムライス', emoji: '🍳', price: 150, friendshipGain: 14, description: 'ケチャップで音符をかいた特製オムライス！' },
  { id: 'food_macaron', name: 'にじいろマカロン', emoji: '🧁', price: 160, friendshipGain: 15, description: 'パリで人気のカラフルマカロン。' },
  { id: 'food_cheesecake', name: '濃厚チーズケーキ', emoji: '🍰', price: 180, friendshipGain: 16, description: 'しっとり上品な音楽カフェの名物ケーキ。' },
  { id: 'food_ramen', name: 'あつあつ音符ラーメン', emoji: '🍜', price: 180, friendshipGain: 16, description: '練習でおなかペコペコのときのスタミナ飯！' },
  { id: 'food_shortcake', name: 'いちごショートケーキ', emoji: '🍓', price: 220, friendshipGain: 20, description: 'みんな大好き！ご褒美の王様ケーキ。' },
  { id: 'food_parfait', name: 'キラキラフルーツパフェ', emoji: '🍨', price: 260, friendshipGain: 24, description: '宝石みたいにフルーツいっぱいの贅沢パフェ！' },
  { id: 'food_gold_tart', name: '👑 黄金りんごタルト', emoji: '🥧', price: 380, friendshipGain: 32, description: '食べると目がハートになる伝説のスイーツ！' },
  { id: 'food_bouquet', name: '💐 音楽の花束ギフト', emoji: '💐', price: 1200, friendshipGain: 80, description: '特別な日のプレゼント！なかよし度が一気に+80！' },
  { id: 'food_royal_cake', name: '🎂 ロイヤル黄金ケーキ', emoji: '🎂', price: 3000, friendshipGain: 180, description: 'パーティー級の超豪華ケーキ！なかよし度+180！' },
];

export const ALL_HOUSE_ITEMS: HouseItem[] = [...WALLPAPERS, ...FLOORS, ...FURNITURES];
export const HOUSE_ITEM_MAP: Record<string, HouseItem> = ALL_HOUSE_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, HouseItem>
);

export const OUTFIT_MAP: Record<string, OutfitItem> = OUTFITS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, OutfitItem>
);

export const FOOD_MAP: Record<string, FoodItem> = FOODS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, FoodItem>
);

export function rollGachaPool<T extends { rarity: SpiritRarity }>(pool: T[]): T {
  const r = Math.random();
  let rarity: SpiritRarity = 'N';
  if (r < 0.08) rarity = 'UR';
  else if (r < 0.28) rarity = 'SR';
  else if (r < 0.62) rarity = 'R';

  const filtered = pool.filter((p) => p.rarity === rarity);
  const src = filtered.length > 0 ? filtered : pool;
  return src[Math.floor(Math.random() * src.length)];
}

/**
 * Deterministic daily rotating Select Shop (like Animal Crossing Nook's Cranny!)
 */
export function getDailySelectShop(
  dateKey: string,
  pinomaruLevel = 1
): {
  houseItems: HouseItem[];
  outfitItems: OutfitItem[];
  saleFood: FoodItem;
} {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const pickUnique = <T,>(arr: T[], count: number, salt: number): T[] => {
    const out: T[] = [];
    const used = new Set<number>();
    let h = (hash + salt * 7919) >>> 0;
    for (let i = 0; i < count && used.size < arr.length; i++) {
      h = (h * 1103515245 + 12345) >>> 0;
      let idx = h % arr.length;
      while (used.has(idx)) idx = (idx + 1) % arr.length;
      used.add(idx);
      out.push(arr[idx]);
    }
    return out;
  };

  const paidHouse = ALL_HOUSE_ITEMS.filter(
    (i) => i.price > 0 && (i.minPinomaruLevel ?? 1) <= pinomaruLevel
  );
  const availOutfits = OUTFITS.filter(
    (o) => o.price > 0 && (o.minPinomaruLevel ?? 1) <= pinomaruLevel
  );
  return {
    houseItems: pickUnique(paidHouse, 3, 1),
    outfitItems: pickUnique(availOutfits, 2, 2),
    saleFood: FOODS[hash % FOODS.length],
  };
}
