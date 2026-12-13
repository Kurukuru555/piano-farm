import React from 'react';
import { Droplets, Home, Shield, Sprout, Zap } from 'lucide-react';
import { CROPS, MAX_PLOTS, SHOP_ITEMS } from '../data/catalog';
import { CropId } from '../types/game';
import { CropArt } from './CropArt';

interface ShopTabProps {
  coins: number;
  unlockedPlots: number;
  nextPlotPrice: number | null;
  seeds: Record<CropId, number>;
  nutritionDrinksOwned: number;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onExpandPlot: () => void;
  onBuyProtection: (kind: 'sprinkler' | 'greenhouse') => void;
  onBuyNutritionDrink: () => void;
}

export const ShopTab: React.FC<ShopTabProps> = ({
  coins,
  unlockedPlots,
  nextPlotPrice,
  seeds,
  nutritionDrinksOwned,
  onBuySeed,
  onExpandPlot,
  onBuyProtection,
  onBuyNutritionDrink,
}) => {
  return (
    <div className="space-y-3">
      {/* Plot Expansion */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Home className="w-4 h-4 text-emerald-600" />
          畑の区画拡張（現在 {unlockedPlots} / {MAX_PLOTS} マス）
        </div>
        <p className="text-[11px] text-stone-500 mt-1">
          マスを増やすと、1回の練習で複数の野菜を同時に育てられます！
        </p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {Array.from({ length: MAX_PLOTS }).map((_, i) => (
              <span
                key={i}
                className={`w-4 h-4 rounded-sm border ${
                  i < unlockedPlots
                    ? 'bg-emerald-400 border-emerald-600'
                    : 'bg-stone-200 border-stone-300'
                }`}
              />
            ))}
          </div>

          {nextPlotPrice !== null ? (
            <button
              type="button"
              disabled={coins < nextPlotPrice}
              onClick={onExpandPlot}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all shrink-0 ${
                coins >= nextPlotPrice
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95'
                  : 'bg-stone-200 text-stone-400 cursor-not-allowed'
              }`}
            >
              +1マス拡張 ({nextPlotPrice.toLocaleString()}G)
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-black">
              最大拡張済み！
            </span>
          )}
        </div>
      </div>

      {/* Useful Items */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Shield className="w-4 h-4 text-sky-600" />
          便利アイテム
        </div>

        {/* Sprinkler */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-sky-50/80 border border-sky-200 p-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5 text-sky-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-stone-800">
                {SHOP_ITEMS.sprinkler.name}
              </div>
              <div className="text-[11px] text-stone-600 leading-snug">
                {SHOP_ITEMS.sprinkler.description}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={coins < SHOP_ITEMS.sprinkler.price}
            onClick={() => onBuyProtection('sprinkler')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${
              coins >= SHOP_ITEMS.sprinkler.price
                ? 'bg-sky-500 hover:bg-sky-600 text-white active:scale-95'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            {SHOP_ITEMS.sprinkler.price}G
          </button>
        </div>

        {/* Greenhouse */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50/80 border border-emerald-200 p-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-stone-800">
                {SHOP_ITEMS.greenhouse.name}
              </div>
              <div className="text-[11px] text-stone-600 leading-snug">
                {SHOP_ITEMS.greenhouse.description}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={coins < SHOP_ITEMS.greenhouse.price}
            onClick={() => onBuyProtection('greenhouse')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${
              coins >= SHOP_ITEMS.greenhouse.price
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            {SHOP_ITEMS.greenhouse.price}G
          </button>
        </div>

        {/* Nutrition Drink */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50/90 border border-amber-200 p-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-stone-800">
                  {SHOP_ITEMS.nutritionDrink.name}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-yellow-200 text-yellow-900">
                  所持 {nutritionDrinksOwned}
                </span>
              </div>
              <div className="text-[11px] text-stone-600 leading-snug">
                {SHOP_ITEMS.nutritionDrink.description}
              </div>
            </div>
          </div>
          <button
            type="button"
            disabled={coins < SHOP_ITEMS.nutritionDrink.price}
            onClick={onBuyNutritionDrink}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${
              coins >= SHOP_ITEMS.nutritionDrink.price
                ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 active:scale-95'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            {SHOP_ITEMS.nutritionDrink.price}G
          </button>
        </div>
      </div>

      {/* Seeds Catalog */}
      <div className="rounded-2xl bg-white/90 border border-amber-200 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-stone-800">
          <Sprout className="w-4 h-4 text-emerald-600" />
          野菜のタネ
        </div>

        <div className="space-y-2">
          {CROPS.map((crop) => {
            const owned = seeds[crop.id] || 0;
            const canBuy1 = coins >= crop.seedPrice;
            const canBuy3 = coins >= crop.seedPrice * 3;

            return (
              <div
                key={crop.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50/60 border border-amber-200/80 p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shrink-0 border border-amber-100">
                    <CropArt cropId={crop.id} progress={1} health="healthy" size={44} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-sm text-stone-800 truncate">
                        {crop.name}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        所持 {owned}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-500 mt-0.5">
                      必要 {crop.requiredPoints.toLocaleString()}pt ・ 基本売値{' '}
                      {crop.basePrice.toLocaleString()}G
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!canBuy1}
                    onClick={() => onBuySeed(crop.id, 1)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-extrabold ${
                      canBuy1
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95'
                        : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {crop.seedPrice}G
                  </button>
                  <button
                    type="button"
                    disabled={!canBuy3}
                    onClick={() => onBuySeed(crop.id, 3)}
                    className={`px-2 py-2 rounded-xl text-[11px] font-bold ${
                      canBuy3
                        ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 active:scale-95'
                        : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    ×3
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
