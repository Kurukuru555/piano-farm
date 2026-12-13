import React from 'react';
import { Coins, ShoppingBag, TrendingUp } from 'lucide-react';
import { CROP_MAP, PREMIUM_TIERS, QUALITY_MAP } from '../data/catalog';
import { getSellPrice } from '../lib/gameEngine';
import { CropId, HarvestedItem } from '../types/game';
import { CropArt } from './CropArt';

interface MarketTabProps {
  basket: HarvestedItem[];
  boomingCrops: CropId[];
  todayKey: string;
  worldSellMult: number;
  worldSellPct: number;
  onSellItem: (itemId: string) => void;
  onSellAll: () => void;
}

export const MarketTab: React.FC<MarketTabProps> = ({
  basket,
  boomingCrops,
  todayKey,
  worldSellMult,
  worldSellPct,
  onSellItem,
  onSellAll,
}) => {
  const totalValue = basket.reduce(
    (sum, item) =>
      sum +
      getSellPrice(item.cropId, item.quality, boomingCrops, item.premiumTier, worldSellMult)
        .price,
    0
  );

  return (
    <div className="space-y-3">
      {/* Daily Market Boom Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-orange-100 to-rose-100 border-2 border-orange-300 p-3.5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm font-black text-orange-950">
            <TrendingUp className="w-4 h-4 text-rose-600" />
            本日のマルシェ高騰品（×1.5倍！）
          </div>
          <span className="text-[10px] font-bold text-orange-800/80">{todayKey}</span>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-2">
          {boomingCrops.map((cropId) => {
            const crop = CROP_MAP[cropId];
            return (
              <div
                key={cropId}
                className="flex items-center gap-2 rounded-xl bg-white/90 border border-orange-200 px-2.5 py-1.5 shadow-2xs"
              >
                <CropArt cropId={cropId} progress={1} health="healthy" size={32} />
                <div>
                  <div className="text-xs font-extrabold text-stone-800">{crop.name}</div>
                  <div className="text-[10px] font-bold text-rose-600">
                    基本 {crop.basePrice}G → {Math.round(crop.basePrice * 1.5)}G〜
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Basket Header & Sell All */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-extrabold text-stone-800">
              出荷カゴ（{basket.length}品）
            </h2>
            {worldSellPct > 0 && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                🌍 旅ボーナス+{worldSellPct}%
              </span>
            )}
          </div>

          {basket.length > 0 && (
            <button
              type="button"
              onClick={onSellAll}
              className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 text-xs font-black shadow-xs flex items-center gap-1 active:scale-95"
            >
              <Coins className="w-3.5 h-3.5" />
              まとめて売却 ({totalValue.toLocaleString()}G)
            </button>
          )}
        </div>

        {basket.length === 0 ? (
          <div className="py-10 text-center text-stone-500 text-xs space-y-1">
            <div className="text-2xl">🧺</div>
            <div className="font-bold">出荷カゴは空です</div>
            <div>ピアノを練習して育った野菜を収穫しよう！</div>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {basket.map((item) => {
              const crop = CROP_MAP[item.cropId];
              const qInfo = QUALITY_MAP[item.quality];
              const premInfo = PREMIUM_TIERS[item.premiumTier || 0];
              const { price, isBooming } = getSellPrice(
                item.cropId,
                item.quality,
                boomingCrops,
                item.premiumTier,
                worldSellMult
              );

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50/70 border border-amber-200/80 p-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shrink-0 border border-amber-100">
                      <CropArt
                        cropId={item.cropId}
                        progress={1}
                        health="healthy"
                        premiumTier={item.premiumTier}
                        size={44}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-sm text-stone-800">
                          {crop.name}
                        </span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border ${qInfo.badgeClass}`}
                        >
                          {qInfo.label} ×{qInfo.multiplier.toFixed(1)}
                        </span>
                        {premInfo.tier > 0 && (
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border ${premInfo.badgeClass}`}
                          >
                            {premInfo.label} ×{premInfo.multiplier}
                          </span>
                        )}
                        {isBooming && (
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                            高騰 ×1.5
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-black text-amber-700 mt-0.5 tabular-nums">
                        売値: {price.toLocaleString()} G
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSellItem(item.id)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-xs active:scale-95 shrink-0"
                  >
                    売る
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
