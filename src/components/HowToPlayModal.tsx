import React from 'react';
import { ArrowRight, HelpCircle, X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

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
                1日20分のピアノで、お部屋もピノまるも豪華にしよう♪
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
        <div className="p-3.5 overflow-y-auto space-y-3 flex-1 text-stone-800">
          {/* 3-Step Visual Loop */}
          <div className="rounded-2xl bg-white border-2 border-emerald-300 p-3 space-y-2 shadow-2xs">
            <div className="text-[11px] font-black text-emerald-800 text-center">
              ✨ ざっくり！あそびの3ステップ
            </div>
            <div className="flex items-center justify-between gap-1 text-center">
              <div className="flex-1 rounded-xl bg-sky-50 border border-sky-200 p-2">
                <div className="text-xl leading-none">🎹</div>
                <div className="text-[10.5px] font-black mt-1">1. ひく</div>
                <div className="text-[9px] font-bold text-stone-500">電子・生ピアノ</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <div className="flex-1 rounded-xl bg-amber-50 border border-amber-200 p-2">
                <div className="text-xl leading-none">💰🥚</div>
                <div className="text-[10.5px] font-black mt-1">2. 貯まる・育つ</div>
                <div className="text-[9px] font-bold text-stone-500">お金＆タマゴ</div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <div className="flex-1 rounded-xl bg-rose-50 border border-rose-200 p-2">
                <div className="text-xl leading-none">🏡🎰</div>
                <div className="text-[10.5px] font-black mt-1">3. 遊ぶ・飾る</div>
                <div className="text-[9px] font-bold text-stone-500">ガチャ＆模様替え</div>
              </div>
            </div>
          </div>

          {/* How to Earn Coins */}
          <div className="rounded-2xl bg-amber-100/80 border-2 border-amber-300 p-3 space-y-1.5">
            <div className="text-xs font-black text-amber-950 flex items-center gap-1.5">
              <span className="text-base">💰</span>
              お金（コイン）＆ガチャチケの稼ぎ方
            </div>
            <div className="space-y-1 text-[11px] font-bold text-stone-800 leading-relaxed">
              <div>
                • <strong>ピアノを弾くだけで自動で増える！</strong>（20分で 約1,000〜2,000G）
              </div>
              <div>
                • <strong>表現力「極」で ×1.5倍！</strong> お部屋に精霊を呼ぶとさらにアップ！
              </div>
              <div>
                • <strong>タマゴがかえると +150〜300G！</strong> ガチャかぶりでも最大+500G！
              </div>
              <div className="text-rose-700 font-black">
                • 🎟️ 練習 <strong>20分ごと</strong> に「ガチャチケ1枚」を無料プレゼント！
              </div>
            </div>
          </div>

          {/* What Grows */}
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
            <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
              <span className="text-base">🌱</span>
              弾くと育つもの（3つ）
            </div>
            <div className="grid grid-cols-1 gap-1.5 text-[11px] font-bold text-stone-700">
              <div className="rounded-xl bg-white/90 px-2.5 py-1.5 border border-emerald-100">
                <strong className="text-emerald-800">🥚 音のタマゴ</strong>：弾き方（高音・低音・和音・表現力・朝/夕）で<strong>30種＋✨キラ色違い</strong>の精霊が誕生！
              </div>
              <div className="rounded-xl bg-white/90 px-2.5 py-1.5 border border-emerald-100">
                <strong className="text-amber-700">🎹 ピノまる</strong>：Lv.100まで8段階進化！レベルが上がると<strong>演奏会の曲・限定レア家具・増築</strong>が解放！
              </div>
              <div className="rounded-xl bg-white/90 px-2.5 py-1.5 border border-emerald-100">
                <strong className="text-rose-600">❤️ なかよし度</strong>：お部屋のピノまる＆精霊に<strong>おやつ・パーティー</strong>をあげて仲良くなろう！
              </div>
            </div>
          </div>

          {/* How to Spend Coins */}
          <div className="rounded-2xl bg-purple-50 border border-purple-200 p-3 space-y-1 text-[11px] font-bold text-stone-700">
            <div className="text-xs font-black text-purple-950 flex items-center gap-1.5 mb-1">
              <span className="text-base">🎰</span>
              貯めたお金の使いみち
            </div>
            <div>• <strong>ガチャ＆日替わりショップ</strong>：家具・壁紙・床・ピノまるの着せ替えを集める（コインガチャは1日10回まで／チケは無制限）</div>
            <div>• <strong>お部屋の増築＆タマゴ枠拡張</strong>：家具を最大12枠、タマゴを最大3個同時に！</div>
            <div>• <strong>パーティー＆タマゴ応援</strong>：音楽フェスや「✨キラキラの粉」でキラ精霊をねらおう！</div>
          </div>

          {/* Connection, Time Rules & Replay */}
          <div className="grid grid-cols-2 gap-2 text-[10.5px] font-bold">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-2.5 space-y-1">
              <div className="text-xs font-black text-sky-900">🔌 つなぎかた</div>
              <p className="text-stone-700 leading-snug">
                右上「ピアノ接続」から電子ピアノ（Bluetooth）または生ピアノ（🎤マイク）を選べます。
              </p>
            </div>
            <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-2.5 space-y-1">
              <div className="text-xs font-black text-indigo-900">⏰ 時間ルール</div>
              <p className="text-stone-700 leading-snug">
                朝6:00〜15:00は成長×2倍！夜21:00〜おやすみ、ゲームは6:00〜20:30まで。
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-amber-200 p-2.5 text-[10.5px] font-bold text-stone-700 leading-snug">
            <span className="font-black text-stone-900">📼 録音＆カレンダー：</span>
            「演奏を録音」した曲はログタブから横画面の<strong>リアルピアノ映像（ハンマー＆弦／ピアノロール）</strong>で鑑賞OK！毎日の練習時間も自動で記録されます。
          </div>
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
