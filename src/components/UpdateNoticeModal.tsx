import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_DATE,
  RELEASE_ITEMS,
  RELEASE_TITLE,
} from '../data/releaseNotes';
import { playSfx } from '../lib/sfx';

interface UpdateNoticeModalProps {
  onClose: (dontShowAgain: boolean) => void;
}

export const UpdateNoticeModal: React.FC<UpdateNoticeModalProps> = ({ onClose }) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const handleClose = () => {
    playSfx('tap');
    onClose(dontShowAgain);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-amber-50 border-2 border-amber-300 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 px-4 py-3 text-white flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-5 h-5 text-amber-200 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-emerald-100 leading-none">
                NEW UPDATE • {RELEASE_DATE} (v{APP_VERSION})
              </div>
              <h2 className="text-sm font-black leading-tight mt-0.5 truncate">
                アップデートのお知らせ
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 rounded-full bg-white/20 hover:bg-white/30 shrink-0"
            aria-label="閉じる"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div className="text-sm font-black text-stone-800 text-center bg-amber-100/80 border border-amber-200 rounded-xl py-1.5 px-2">
            ✨ {RELEASE_TITLE}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
            {RELEASE_ITEMS.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-amber-200/80 p-2.5 shadow-2xs flex items-start gap-2.5"
              >
                <span className="text-lg leading-none mt-0.5 shrink-0">{item.emoji}</span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-stone-800 leading-snug">
                    {item.title}
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed mt-0.5">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Checkbox + Close Button */}
          <div className="pt-1 space-y-2.5 border-t border-amber-200/80">
            <label className="flex items-center justify-center gap-2 cursor-pointer select-none py-1">
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="w-4 h-4 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
              />
              <span className="text-xs font-bold text-stone-700">
                次回から表示しない
              </span>
            </label>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-sm font-black shadow-md active:scale-[0.98] transition-all"
            >
              OK！あそぶ 🎹
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
