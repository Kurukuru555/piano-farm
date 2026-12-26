export type SpiritRarity = 'N' | 'R' | 'SR' | 'UR';
export type SpiritAffinity = 'morning' | 'high' | 'low' | 'chord' | 'expressive' | 'sunset';

export interface SpiritSpecies {
  id: string;
  name: string;
  rarity: SpiritRarity;
  affinity: SpiritAffinity;
  bodyColor: string;
  accentColor: string;
  motif: 'eighth' | 'treble' | 'heart' | 'star' | 'cat' | 'bunny' | 'bear' | 'cloud' | 'dragon' | 'crown';
  personality: string;
  favoriteFoodId: string;
  speeches: string[];
  description: string;
}

export const RARITY_STYLE: Record<
  SpiritRarity,
  { label: string; badgeClass: string; borderClass: string; coinBonus: number }
> = {
  N: {
    label: 'N',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-300',
    borderClass: 'border-stone-200',
    coinBonus: 2,
  },
  R: {
    label: 'R',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    borderClass: 'border-sky-300',
    coinBonus: 5,
  },
  SR: {
    label: 'SR',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    borderClass: 'border-purple-300',
    coinBonus: 10,
  },
  UR: {
    label: 'UR',
    badgeClass: 'bg-gradient-to-r from-amber-200 via-pink-200 to-sky-200 text-amber-950 border-amber-400',
    borderClass: 'border-amber-400',
    coinBonus: 20,
  },
};

export const AFFINITY_LABEL: Record<SpiritAffinity, string> = {
  morning: '☀️ 朝練タイプ',
  high: '✨ キラキラ高音タイプ',
  low: '🐻 どっしり低音タイプ',
  chord: '🎶 ハーモニー和音タイプ',
  expressive: '👑 表現力タイプ',
  sunset: '🌇 夕暮れロマンタイプ',
};

export const SPIRIT_SPECIES: SpiritSpecies[] = [
  // ---- Morning ----
  {
    id: 'sp_asatsuyu',
    name: 'あさづゆピョン',
    rarity: 'N',
    affinity: 'morning',
    bodyColor: '#bae6fd',
    accentColor: '#0284c7',
    motif: 'bunny',
    personality: '早起きさん',
    favoriteFoodId: 'food_pancake',
    speeches: ['おはよう！朝の音はきもちいいね☀️', 'きょうも1曲いっしょにひこう！', 'おひさまポカポカ〜♪'],
    description: '朝の練習が大好きな、みずみずしい音符うさぎ。',
  },
  {
    id: 'sp_sunflower',
    name: 'ひまわりメロ',
    rarity: 'N',
    affinity: 'morning',
    bodyColor: '#fef08a',
    accentColor: '#ea580c',
    motif: 'eighth',
    personality: 'げんきいっぱい',
    favoriteFoodId: 'food_omelette',
    speeches: ['太陽パワー2倍だー！弾くぞー！', '明るい音がだーいすき！', 'ピノまるとお散歩したよ🌻'],
    description: '太陽の光をあびてリズムを刻む元気な精霊。',
  },
  {
    id: 'sp_morning_cat',
    name: 'モーニングミケ',
    rarity: 'R',
    affinity: 'morning',
    bodyColor: '#fed7aa',
    accentColor: '#c2410c',
    motif: 'cat',
    personality: 'のんびり屋',
    favoriteFoodId: 'food_pudding',
    speeches: ['にゃ〜ん、朝のピアノで目がさめたよ', 'あったかいおやつが食べたいにゃ', 'そのメロディ、すきにゃ♪'],
    description: 'ピアノのそばで日向ぼっこをする音楽ねこ。',
  },
  {
    id: 'sp_sunrise_bird',
    name: 'あかつきカナリア',
    rarity: 'SR',
    affinity: 'morning',
    bodyColor: '#fde047',
    accentColor: '#f43f5e',
    motif: 'star',
    personality: 'うたうたい',
    favoriteFoodId: 'food_shortcake',
    speeches: ['きみのピアノに合わせて歌うね🎵', '朝一番のハーモニー、最高だよ！', 'キラキラの1日にしようね✨'],
    description: '透き通る歌声で朝を知らせる音楽の鳥精霊。',
  },
  {
    id: 'sp_aurora_angel',
    name: 'オーロラソナタ',
    rarity: 'UR',
    affinity: 'morning',
    bodyColor: '#a7f3d0',
    accentColor: '#6366f1',
    motif: 'crown',
    personality: '気品あふれる',
    favoriteFoodId: 'food_gold_tart',
    speeches: ['朝の清らかな音色に導かれたよ✨', 'きみとピノまるは最高のコンビだね', '虹色の音符をプレゼントするね🌈'],
    description: '朝の太陽パワーが満ちたときにだけ現れる伝説の精霊。',
  },

  // ---- High Notes ----
  {
    id: 'sp_kirari',
    name: 'キラリん',
    rarity: 'N',
    affinity: 'high',
    bodyColor: '#fbcfe8',
    accentColor: '#db2777',
    motif: 'star',
    personality: 'おしゃれ好き',
    favoriteFoodId: 'food_macaron',
    speeches: ['高い音ってキラキラしてかわいいね！', 'お部屋のもようがえ、たのしみ〜💖', 'ピノまるのコーデ素敵だね！'],
    description: '高い鍵盤の響きから生まれたお星さま精霊。',
  },
  {
    id: 'sp_bell_bunny',
    name: 'すずねウサ',
    rarity: 'N',
    affinity: 'high',
    bodyColor: '#f5d0fe',
    accentColor: '#a21caf',
    motif: 'bunny',
    personality: 'はずかしがり',
    favoriteFoodId: 'food_cookie',
    speeches: ['チリンチリン♪ すずの音がするよ', 'もっと高い音もきかせてほしいな', 'おやつ…くれるの？うれしい！'],
    description: '鈴のような高音が鳴ると耳がピョコンと動く。',
  },
  {
    id: 'sp_flute_cloud',
    name: 'そよかぜモコ',
    rarity: 'R',
    affinity: 'high',
    bodyColor: '#e0f2fe',
    accentColor: '#0ea5e9',
    motif: 'cloud',
    personality: 'ふわふわマイペース',
    favoriteFoodId: 'food_melon_soda',
    speeches: ['ふわふわ〜、風みたいな音色だね☁️', '雲の上でピアノきいてる気分♪', 'ピノまるとお昼寝したいな'],
    description: '軽やかな右手のメロディに乗って浮かぶ雲の精霊。',
  },
  {
    id: 'sp_crystal_cat',
    name: 'クリスタルにゃん',
    rarity: 'SR',
    affinity: 'high',
    bodyColor: '#cffafe',
    accentColor: '#06b6d4',
    motif: 'cat',
    personality: 'ロマンチスト',
    favoriteFoodId: 'food_parfait',
    speeches: ['宝石みたいな音色だね💎', 'トリルやアルペジオがだいすきにゃ', 'お部屋にキラキラの家具おきたいね'],
    description: '透明なクリスタルの鈴を持つ気品ある高音ねこ。',
  },
  {
    id: 'sp_celesta_queen',
    name: 'チェレスタ姫',
    rarity: 'UR',
    affinity: 'high',
    bodyColor: '#fce7f3',
    accentColor: '#ec4899',
    motif: 'crown',
    personality: 'プリンセス気質',
    favoriteFoodId: 'food_shortcake',
    speeches: ['まぁ！なんて美しい高音のきらめき✨', '舞踏会みたいな演奏会をひらきましょう', 'あなたのために王冠を磨いてきたわ👑'],
    description: '最高音域の美しい響きにだけ応える妖精のプリンセス。',
  },

  // ---- Low Notes ----
  {
    id: 'sp_donkuma',
    name: 'ドンドンぐま',
    rarity: 'N',
    affinity: 'low',
    bodyColor: '#d6b48c',
    accentColor: '#78350f',
    motif: 'bear',
    personality: '力もち・やさしい',
    favoriteFoodId: 'food_omelette',
    speeches: ['ドーンと低い音、かっこいいぞ！', '左手もしっかり練習しててえらいね🐻', 'おなかすいたなぁ、オムライス食べたい！'],
    description: '低音弦の響きが大好きな力もちの音楽ぐま。',
  },
  {
    id: 'sp_cello_moco',
    name: 'チェロぽん',
    rarity: 'N',
    affinity: 'low',
    bodyColor: '#fdba74',
    accentColor: '#9a3412',
    motif: 'eighth',
    personality: 'おちつきがある',
    favoriteFoodId: 'food_cheesecake',
    speeches: ['あたたかい低音は心が落ち着くね', 'ゆっくり丁寧にひくのも大事だよ', 'いいリズムでベースが響いてる♪'],
    description: '木のぬくもりのような低音を愛する精霊。',
  },
  {
    id: 'sp_tuba_bear',
    name: 'テューバ親方',
    rarity: 'R',
    affinity: 'low',
    bodyColor: '#cbd5e1',
    accentColor: '#334155',
    motif: 'bear',
    personality: '頼れるアニキ',
    favoriteFoodId: 'food_ramen',
    speeches: ['おう！しっかりした左手の土台だな！', '困ったことがあったら俺に任せな', 'みんなで大合奏しようぜ！'],
    description: '楽団の低音を支える頼もしい親方ぐま。',
  },
  {
    id: 'sp_bass_dragon',
    name: 'フォルテドラコ',
    rarity: 'SR',
    affinity: 'low',
    bodyColor: '#86efac',
    accentColor: '#15803d',
    motif: 'dragon',
    personality: 'アツい魂',
    favoriteFoodId: 'food_gold_tart',
    speeches: ['ガオー！迫力満点のフォルテだ🔥', '力強い低音で元気100倍だぜ！', 'もっとカッコいい曲きかせてくれ！'],
    description: '迫力あるフォルテの低音に惹かれてやってくる子ドラゴン。',
  },
  {
    id: 'sp_titan_organ',
    name: 'グランド・レオン',
    rarity: 'UR',
    affinity: 'low',
    bodyColor: '#fde68a',
    accentColor: '#b45309',
    motif: 'dragon',
    personality: '威厳ある王様',
    favoriteFoodId: 'food_gold_tart',
    speeches: ['重厚なる低音の響き、見事なり！', 'この音楽ハウスを黄金の殿堂にしよう', 'きみの成長を見守っておるぞ🦁'],
    description: '荘厳な低音和音から誕生する伝説の音楽竜。',
  },

  // ---- Chord / Harmony ----
  {
    id: 'sp_waon_heart',
    name: 'ハーモにぃ',
    rarity: 'N',
    affinity: 'chord',
    bodyColor: '#fecdd3',
    accentColor: '#e11d48',
    motif: 'heart',
    personality: 'なかよし大好き',
    favoriteFoodId: 'food_cookie',
    speeches: ['音と音が重なるとあったかいね💕', 'みんなと仲良くするのが一番！', '両手でひくとすっごくきれいだよ'],
    description: '和音が響くたびにハートがふくらむやさしい精霊。',
  },
  {
    id: 'sp_duo_bunny',
    name: 'デュエットうさ',
    rarity: 'N',
    affinity: 'chord',
    bodyColor: '#ddd6fe',
    accentColor: '#7c3aed',
    motif: 'bunny',
    personality: 'おしゃべり好き',
    favoriteFoodId: 'food_macaron',
    speeches: ['ねぇねぇ、ピノまるとデュエットしよ！', '和音のひびきって魔法みたいだね', 'きょうのお部屋、とってもオシャレ♪'],
    description: 'ふたつの音が重なる瞬間が大好きなうさぎ精霊。',
  },
  {
    id: 'sp_chord_cat',
    name: 'ジャズキャット',
    rarity: 'R',
    affinity: 'chord',
    bodyColor: '#c7d2fe',
    accentColor: '#4338ca',
    motif: 'cat',
    personality: 'クールでおしゃれ',
    favoriteFoodId: 'food_cheesecake',
    speeches: ['おしゃれなコード進行だにゃ〜🎷', 'ペダルをふむとムード満点だね', 'チーズケーキとピアノは最高の組み合わせ'],
    description: '豊かな和音を聴くとしっぽでスウィングする猫。',
  },
  {
    id: 'sp_symphony_cloud',
    name: 'シンフォニー雲',
    rarity: 'SR',
    affinity: 'chord',
    bodyColor: '#a5f3fc',
    accentColor: '#0369a1',
    motif: 'cloud',
    personality: 'おおらか',
    favoriteFoodId: 'food_pancake',
    speeches: ['オーケストラみたいな広がりだね！', 'お部屋じゅうが音楽でいっぱいだよ', 'みんなの笑顔がいちばんの宝物☁️'],
    description: 'いくつもの音色が溶け合って生まれた交響曲の雲。',
  },
  {
    id: 'sp_rainbow_muse',
    name: 'レインボーミューズ',
    rarity: 'UR',
    affinity: 'chord',
    bodyColor: '#fde68a',
    accentColor: '#ec4899',
    motif: 'treble',
    personality: '音楽の女神',
    favoriteFoodId: 'food_parfait',
    speeches: ['7色のハーモニーが奇跡をよぶわ🌈', 'あなたの演奏に心から拍手を送るね！', 'ずっと音楽を好きでいてね✨'],
    description: '美しい両手和音を奏でた者に微笑む虹の音楽精霊。',
  },

  // ---- Expressive ----
  {
    id: 'sp_poco',
    name: 'ピアニッシモん',
    rarity: 'N',
    affinity: 'expressive',
    bodyColor: '#e2e8f0',
    accentColor: '#64748b',
    motif: 'cloud',
    personality: '繊細・やさしい',
    favoriteFoodId: 'food_pudding',
    speeches: ['そ〜っと優しい音、きもちいいな…', '強弱をつけると曲が生きてくるね', '静かな音にも耳をすませてみよう♪'],
    description: 'そっと触れるような優しいタッチが大好きな精霊。',
  },
  {
    id: 'sp_crescendo',
    name: 'クレッシェン太',
    rarity: 'R',
    affinity: 'expressive',
    bodyColor: '#fca5a5',
    accentColor: '#b91c1c',
    motif: 'eighth',
    personality: 'ドラマチック',
    favoriteFoodId: 'food_ramen',
    speeches: ['だんだん大きく…ドカーン！最高！', '感情をこめて弾くのって楽しいね！', 'ピノまるも感動してたよ🔥'],
    description: '弱音から強音へ盛り上がる瞬間が大好きな熱血精霊。',
  },
  {
    id: 'sp_velvet_bear',
    name: 'レガートぐま',
    rarity: 'R',
    affinity: 'expressive',
    bodyColor: '#e9d5ff',
    accentColor: '#7e22ce',
    motif: 'bear',
    personality: 'おだやか紳士',
    favoriteFoodId: 'food_cheesecake',
    speeches: ['なめらかなレガート、うっとりするね', 'ペダルの使い方がとても上手だよ', '今日も素敵な演奏をありがとう🐻'],
    description: '音と音がなめらかにつながる演奏を愛する紳士ぐま。',
  },
  {
    id: 'sp_virtuoso_cat',
    name: 'マエストロにゃん',
    rarity: 'SR',
    affinity: 'expressive',
    bodyColor: '#fef3c7',
    accentColor: '#d97706',
    motif: 'cat',
    personality: '完璧主義の師匠',
    favoriteFoodId: 'food_shortcake',
    speeches: ['ブラボー！！表現力バッチリだにゃ👏', 'まるでコンサートホールにいるみたい！', 'この調子でピノまるもLv.100だにゃ'],
    description: '高い表現力スコアを出したときに現れる巨匠ねこ。',
  },
  {
    id: 'sp_starlight_maestro',
    name: 'きわみ星ノまる',
    rarity: 'UR',
    affinity: 'expressive',
    bodyColor: '#fef08a',
    accentColor: '#8b5cf6',
    motif: 'crown',
    personality: '伝説の音楽家',
    favoriteFoodId: 'food_gold_tart',
    speeches: ['極上の表現力…まさに奇跡の音色だ✨', 'ピノまると一緒に伝説をつくろう！', 'きみの音楽は世界を明るくするよ🌟'],
    description: '「極」の表現力に魅せられて舞い降りた星光の精霊王。',
  },

  // ---- Sunset / Evening ----
  {
    id: 'sp_yuyake_chan',
    name: 'ゆうやけ音ちゃん',
    rarity: 'N',
    affinity: 'sunset',
    bodyColor: '#fdba74',
    accentColor: '#ea580c',
    motif: 'heart',
    personality: 'あまえんぼう',
    favoriteFoodId: 'food_pancake',
    speeches: ['夕方の空ってオレンジできれいだね🌇', '学校おわりのピアノ、おつかれさま！', 'きょうあったこと、おしえて〜♪'],
    description: '夕暮れのあたたかな光と一緒に現れる精霊。',
  },
  {
    id: 'sp_nocturne_bunny',
    name: 'ノクターンうさ',
    rarity: 'R',
    affinity: 'sunset',
    bodyColor: '#c4b5fd',
    accentColor: '#5b21b6',
    motif: 'bunny',
    personality: '夢見がち',
    favoriteFoodId: 'food_macaron',
    speeches: ['ゆうぐれのメロディって切なくて素敵', 'お星さまが出てくるのが楽しみだね🌙', 'ピノまるとお茶会したいな☕'],
    description: '夕暮れ〜夜想曲のムードが大好きなうさぎ精霊。',
  },
  {
    id: 'sp_moon_cat',
    name: 'みかづきミャオ',
    rarity: 'SR',
    affinity: 'sunset',
    bodyColor: '#a5b4fc',
    accentColor: '#312e81',
    motif: 'cat',
    personality: 'ミステリアス',
    favoriteFoodId: 'food_parfait',
    speeches: ['三日月の下で聴くピアノは格別だにゃ🌙', '21時のおやすみ前にあと1曲どう？', '夢の中でもピアノが弾けそうだにゃ'],
    description: '夕暮れの空に三日月が浮かぶころ姿を現す神秘のねこ。',
  },
  {
    id: 'sp_twilight_dragon',
    name: 'トワイライト竜',
    rarity: 'SR',
    affinity: 'sunset',
    bodyColor: '#f9a8d4',
    accentColor: '#9d174d',
    motif: 'dragon',
    personality: 'ロマン派の冒険家',
    favoriteFoodId: 'food_melon_soda',
    speeches: ['夕焼けの空を音符にのって飛ぼう！', '今日の頑張りはぜったい明日につながるよ', 'メロンソーダで乾杯だー！🥤'],
    description: '夕焼け雲の向こうから飛んでくるピンク色の音楽竜。',
  },
  {
    id: 'sp_galaxy_spirit',
    name: 'ぎんがのピアニスト',
    rarity: 'UR',
    affinity: 'sunset',
    bodyColor: '#818cf8',
    accentColor: '#fbbf24',
    motif: 'star',
    personality: '宇宙の旅人',
    favoriteFoodId: 'food_gold_tart',
    speeches: ['星の海まで、きみのピアノが届いたよ🌌', 'お部屋に星空をかざってみない？', 'ピノまると銀河コンサートを開こう✨'],
    description: '夕暮れから星空へ移ろう瞬間にだけ出会える銀河の精霊。',
  },
];

export const SPIRIT_MAP: Record<string, SpiritSpecies> = SPIRIT_SPECIES.reduce(
  (acc, s) => {
    acc[s.id] = s;
    return acc;
  },
  {} as Record<string, SpiritSpecies>
);

/**
 * Picks a spirit species biased by how the player played while warming the egg!
 */
export function rollSpiritFromEgg(params: {
  highNotes: number;
  lowNotes: number;
  chordNotes: number;
  avgExpressiveness: number;
  skyPhase: string;
}): { species: SpiritSpecies; isShiny: boolean } {
  const { highNotes, lowNotes, chordNotes, avgExpressiveness, skyPhase } = params;
  const total = Math.max(1, highNotes + lowNotes);

  // Determine dominant affinity from actual playing style!
  let affinity: SpiritAffinity = 'morning';
  if (avgExpressiveness >= 72) {
    affinity = 'expressive';
  } else if (chordNotes / total >= 0.35) {
    affinity = 'chord';
  } else if (skyPhase === 'sunset' || skyPhase === 'dusk') {
    affinity = 'sunset';
  } else if (skyPhase === 'morning' && Math.random() < 0.55) {
    affinity = 'morning';
  } else if (lowNotes > highNotes * 1.15) {
    affinity = 'low';
  } else if (highNotes > lowNotes * 1.15) {
    affinity = 'high';
  } else {
    const pool: SpiritAffinity[] = ['morning', 'high', 'low', 'chord', 'expressive', 'sunset'];
    affinity = pool[Math.floor(Math.random() * pool.length)];
  }

  // Roll rarity (higher expressiveness boosts SR/UR odds!)
  const r = Math.random();
  const urRate = avgExpressiveness >= 75 ? 0.14 : 0.07;
  const srRate = avgExpressiveness >= 60 ? 0.28 : 0.18;
  const rRate = 0.35;

  let rarity: SpiritRarity = 'N';
  if (r < urRate) rarity = 'UR';
  else if (r < urRate + srRate) rarity = 'SR';
  else if (r < urRate + srRate + rRate) rarity = 'R';

  // Prefer matching affinity + rarity, fallback smoothly
  const exact = SPIRIT_SPECIES.filter((s) => s.affinity === affinity && s.rarity === rarity);
  const byAffinity = SPIRIT_SPECIES.filter((s) => s.affinity === affinity);
  const byRarity = SPIRIT_SPECIES.filter((s) => s.rarity === rarity);
  const pool = exact.length > 0 ? exact : byAffinity.length > 0 ? byAffinity : byRarity;
  const species = pool[Math.floor(Math.random() * pool.length)] || SPIRIT_SPECIES[0];

  // 8% chance of ultra-cute Rainbow Shiny!
  const isShiny = Math.random() < 0.08;
  return { species, isShiny };
}
