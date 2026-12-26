import React from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

const GUIDE_SECTIONS = [
  {
    emoji: '🎹',
    title: '① ピアノをつなごう（電子ピアノも生ピアノもOK！）',
    color: 'bg-sky-50 border-sky-200',
    points: [
      '右上の「ピアノ接続」ボタンから、電子ピアノ（Bluetooth MIDI）や USB接続 ができます。',
      '生ピアノ（アコースティックピアノ）のおうちは「🎤 マイク入力をはじめる」をタップするだけでOK！',
    ],
  },
  {
    emoji: '☀️',
    title: '② 太陽パワー＆おやすみタイム',
    color: 'bg-amber-50 border-amber-200',
    points: [
      '朝 6:00〜15:00 は「太陽パワー ×2.00倍」！早い時間に練習するほどぐんぐん育ちます。',
      '夜 21:00〜翌 5:59 はおやすみタイム（成長ストップ）。ミニゲームは 朝 6:00〜夜 20:30 まで遊べます。',
    ],
  },
  {
    emoji: '🥚',
    title: '③ 音のタマゴ＆おんぷ精霊（全30種＋キラ色違い）',
    color: 'bg-emerald-50 border-emerald-200',
    points: [
      'ピアノを弾くとタマゴがあたたまり、100%で「おんぷ精霊」が誕生します！',
      '高い音・低い音・和音・表現力（強弱やペダル）・時間帯（朝／夕方）によって生まれる精霊が変わるよ。',
      '「精霊」タブでニックネームをつけたり、最大5匹をお部屋に招待してコイン獲得をアップできます（同じ精霊は★5までパワーアップ！）。',
    ],
  },
  {
    emoji: '🏡',
    title: '④ お部屋づくり・着せ替え・おやつタイム',
    color: 'bg-rose-50 border-rose-200',
    points: [
      'お部屋のピノまるや精霊をタップするとおしゃべりしてくれるよ！',
      '「🍰 おやつ」をあげると、なかよし度がアップ！大好物を見つけると2倍よろこんでくれます。',
      '「コーデ」タブで壁紙・床・家具（増築で最大12枠！）・ピノまるの帽子やメガネ・マントを自由にカスタマイズできます。',
    ],
  },
  {
    emoji: '🎰',
    title: '⑤ ガチャ＆きょうのセレクトショップ',
    color: 'bg-purple-50 border-purple-200',
    points: [
      '練習を 20分 つづけるごとに「🎟️ ガチャチケット」を1枚プレゼント（チケは無制限で引けるよ！）。',
      'コインでのガチャは1日10回まで。ピノまるが Lv.40 / 50 / 60 / 70 / 85 / 100 になると新しい限定レア家具＆衣装もどんどん解放されます！',
    ],
  },
  {
    emoji: '🎵',
    title: '⑥ ピノまるの進化＆演奏会・リアルピアノ録音再生',
    color: 'bg-indigo-50 border-indigo-200',
    points: [
      '練習するほどピノまるがレベルアップ（全8段階・Lv.100）！進化するとオリジナル曲を演奏してくれます。',
      '「演奏を録音」で残した曲は、「ログ」タブから横画面のリアルピアノ映像（ハンマー＆弦 ／ 光るピアノロール切替）で鑑賞できます。',
      '毎日の打鍵数と推定練習時間は「ログ」のカレンダーに自動記録されるので、💮はなまるを集めよう！',
    ],
  },
];

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-amber-100 to-emerald-100 border-b border-amber-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-sm font-black text-stone-800">
                ぴのまるの音楽ハウス あそびかた
              </h2>
              <p className="text-[10px] font-bold text-stone-500">
                毎日のピアノ練習で、お部屋もピノまるもにぎやかに♪
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-1.5 rounded-full bg-white/80 hover:bg-white text-stone-600 shadow-2xs active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 overflow-y-auto space-y-2.5 flex-1">
          {GUIDE_SECTIONS.map((sec) => (
            <div
              key={sec.title}
              className={`rounded-2xl border p-3 space-y-1.5 ${sec.color}`}
            >
              <div className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                <span className="text-base leading-none">{sec.emoji}</span>
                <span>{sec.title}</span>
              </div>
              <ul className="space-y-1 text-[11px] font-bold text-stone-700 leading-relaxed pl-1">
                {sec.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-600 shrink-0">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-amber-200 bg-white/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-xs font-black shadow-xs active:scale-95"
          >
            わかった！あそぶ♪
          </button>
        </div>
      </div>
    </div>
  );
};
