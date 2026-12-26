import React, { useEffect, useState } from 'react';
import { playSfx } from '../lib/sfx';

interface DopagakiThiefModalProps {
  onConfirmReset: () => void;
}

const STOLEN_EMOJIS = ['🏆', '🎹', '👑', '💎', '🌈', '💰', '🎩', '🦋', '🍰', '🛋️', '🦄', '🎸'];

export const DopagakiThiefModal: React.FC<DopagakiThiefModalProps> = ({
  onConfirmReset,
}) => {
  // 0: Appears! -> 1: Stealing items into sack! -> 2: Runs away & Pinomaru rallies!
  const [step, setStep] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    playSfx('error');
    const t1 = window.setTimeout(() => {
      setStep(1);
      playSfx('coin');
    }, 2000);
    const t2 = window.setTimeout(() => {
      setStep(2);
      playSfx('travel');
    }, 4800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 border-2 border-amber-400/80 p-5 text-white shadow-2xl space-y-4 relative overflow-hidden">
        {/* Alert Banner */}
        <div className="text-center">
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-black tracking-wide ${
              step === 2
                ? 'bg-emerald-400 text-emerald-950'
                : 'bg-rose-500 text-white animate-pulse'
            }`}
          >
            {step === 0
              ? '🚨 緊急イベント発生！！'
              : step === 1
                ? '💨 アイテムが吸い込まれていく！！'
                : '✨ 新バランスでリスタート！'}
          </span>
        </div>

        {/* Stage Illustration */}
        <div className="relative h-44 rounded-2xl bg-slate-950/75 border border-indigo-700/60 flex items-center justify-center overflow-hidden">
          {/* Flying stolen items in step 1 */}
          {step === 1 && (
            <div className="pointer-events-none absolute inset-0">
              {STOLEN_EMOJIS.map((emoji, idx) => (
                <span
                  key={idx}
                  className="absolute text-2xl animate-ping"
                  style={{
                    left: `${10 + ((idx * 23) % 78)}%`,
                    top: `${12 + ((idx * 19) % 68)}%`,
                    animationDuration: `${0.7 + (idx % 3) * 0.25}s`,
                  }}
                >
                  {emoji}
                </span>
              ))}
            </div>
          )}

          {/* Dopagaki Thief Character SVG */}
          <div
            className={`transition-all duration-700 ${
              step === 0
                ? 'scale-100 translate-x-0'
                : step === 1
                  ? 'scale-110 -translate-y-1 animate-bounce'
                  : 'translate-x-56 opacity-0 scale-75'
            }`}
          >
            <svg width="136" height="136" viewBox="0 0 130 130" className="drop-shadow-lg">
              {/* Huge Green Karakura Thief Sack */}
              <ellipse cx="94" cy="78" rx="28" ry="26" fill="#15803d" stroke="#052e16" strokeWidth="3" />
              <path d="M 80 68 Q 94 58 108 68" fill="none" stroke="#86efac" strokeWidth="2.5" strokeDasharray="4 4" />
              <path d="M 78 82 Q 94 94 110 82" fill="none" stroke="#86efac" strokeWidth="2.5" strokeDasharray="4 4" />
              <circle cx="88" cy="54" r="6" fill="#16a34a" stroke="#052e16" strokeWidth="2.5" />

              {/* Body (Hoodie) */}
              <rect x="28" y="64" width="48" height="44" rx="18" fill="#1e293b" stroke="#f43f5e" strokeWidth="2.5" />
              {/* Lightning Bolt on Hoodie */}
              <polygon points="54,74 46,88 53,88 49,100 60,84 53,84" fill="#facc15" />

              {/* Head */}
              <circle cx="52" cy="44" r="24" fill="#fde68a" stroke="#78350f" strokeWidth="2.5" />

              {/* Backwards Cap */}
              <path d="M 28 38 Q 52 14 76 38 Z" fill="#e11d48" stroke="#4c0519" strokeWidth="2.5" />
              <rect x="66" y="32" width="18" height="7" rx="3" fill="#be123c" stroke="#4c0519" strokeWidth="2" />

              {/* Cool Pixel / Neon Sunglasses */}
              <rect x="33" y="38" width="17" height="11" rx="2.5" fill="#09090b" stroke="#38bdf8" strokeWidth="2" />
              <rect x="54" y="38" width="17" height="11" rx="2.5" fill="#09090b" stroke="#f43f5e" strokeWidth="2" />
              <line x1="50" y1="43" x2="54" y2="43" stroke="#e2e8f0" strokeWidth="2" />
              <line x1="36" y1="41" x2="41" y2="41" stroke="#ffffff" strokeWidth="2" />
              <line x1="57" y1="41" x2="62" y2="41" stroke="#ffffff" strokeWidth="2" />

              {/* Cheeky Grin */}
              <path d="M 41 55 Q 52 65 63 55 Z" fill="#ffffff" stroke="#78350f" strokeWidth="2" />
              {/* Smartphone in left hand */}
              <rect x="14" y="68" width="14" height="22" rx="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
              <rect x="17" y="71" width="8" height="14" rx="1" fill="#fef08a" />
            </svg>
          </div>

          {/* Step 2: Pinomaru Rallies! */}
          {step === 2 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 animate-bounce-in px-4 text-center">
              <div className="text-4xl">🎹✨</div>
              <div className="text-sm font-black text-amber-300">
                どろぼうが逃げていった…！
              </div>
              <div className="text-[11px] font-bold text-indigo-100 leading-relaxed">
                ピノまるのレベル・カレンダー・録音はぜんぶ無事だよ！<br />
                かくしておいた <span className="text-amber-300 font-black">1,000G と ガチャチケ2枚</span> で再スタート！
              </div>
            </div>
          )}
        </div>

        {/* Dialogue Box */}
        <div className="rounded-2xl bg-white/10 border border-white/20 p-3 text-xs leading-relaxed min-h-[74px]">
          {step === 0 && (
            <>
              <div className="font-black text-rose-400 mb-0.5">😈 ドパガキどろぼう</div>
              <p className="font-bold">
                「ヒャッハー！ガチャで当てたレア家具も着せ替えもコインも、ぜ〜んぶオレ様がいただきだぜ！！」
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <div className="font-black text-amber-300 mb-0.5">😈 ドパガキどろぼう</div>
              <p className="font-bold">
                「ズガガガッ！家具も衣装もおやつもおんぷ精霊も、ごっそり風呂敷につめこんだぜ〜！取り返せるもんなら毎日20分ピアノ弾いてみな〜！バイビ〜💨」
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <div className="font-black text-emerald-300 mb-0.5">🌟 ピノまる</div>
              <p className="font-bold">
                「うわーん、ぜんぶ盗まれちゃった！でも大丈夫！20分＝5,000打鍵の新バランスで、前よりもっとすっごい音楽ハウスを一緒につくろうね！」
              </p>
            </>
          )}
        </div>

        {/* Action Button */}
        {step === 2 ? (
          <button
            type="button"
            onClick={onConfirmReset}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 text-stone-950 text-sm font-black shadow-lg active:scale-95"
          >
            🔥 よし！ゼロから取り返すぞ！！
          </button>
        ) : (
          <div className="text-center text-[10px] font-bold text-indigo-300">
            アニメーション再生中…
          </div>
        )}
      </div>
    </div>
  );
};
