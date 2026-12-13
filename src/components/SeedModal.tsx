import React from 'react';
import { X, Sprout } from 'lucide-react';
import { CROPS } from '../data/catalog';
import { CropId } from '../types/game';
import { CropArt } from './CropArt';

interface SeedModalProps {
  plotIndex: number;
  seeds: Record<CropId, number>;
  coins: number;
  onSelectSeed: (cropId: CropId) => void;
  onQuickBuyAndPlant: (cropId: CropId) => void;
  onClose: () => void;
}

export const SeedModal: React.FC<SeedModalProps> = ({
  plotIndex,
  seeds,
  coins,
  onSelectSeed,
  onQuickBuyAndPlant,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-200 shadow-xl p-4 max-h-[82dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-amber-200">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-stone-800">
              畑 #{plotIndex + 1} にタネを植える
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-amber-100 text-stone-600 hover:bg-amber-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 space-y-2 overflow-y-auto pr-1">
          {CROPS.map((crop) => {
            const owned = seeds[crop.id] || 0;
            const canAfford = coins >= crop.seedPrice;

            return (
              <div
                key={crop.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-white border border-amber-200/80 p-2.5 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                    <CropArt cropId={crop.id} progress={1} health="healthy" size={44} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-stone-800 truncate">
                        {crop.name}
                      </span>
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        所持 {owned}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      必要 {crop.requiredPoints.toLocaleString()}pt ・ 基本売値{' '}
                      {crop.basePrice.toLocaleString()}G
                    </div>
                  </div>
                </div>

                {owned > 0 ? (
                  <button
                    type="button"
                    onClick={() => onSelectSeed(crop.id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-xs active:scale-95 shrink-0"
                  >
                    植える
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onQuickBuyAndPlant(crop.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 active:scale-95'
                        : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {crop.seedPrice}Gで買って植える
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
