import React, { useMemo, useState } from 'react';
import { Cookie, Gift, ShoppingBag, Sparkles, Ticket } from 'lucide-react';
import { ALL_HOUSE_ITEMS, FOODS, getDailySelectShop, OUTFITS } from '../data/houseCatalog';
import { RARITY_STYLE } from '../data/spiritsCatalog';

interface GachaResultItem {
  id: string;
  name: string;
  emoji: string;
  rarity: 'N' | 'R' | 'SR' | 'UR';
  isNew: boolean;
  bonusCoins?: number;
  bonusFoodEmoji?: string;
}

interface GachaTabProps {
  coins: number;
  gachaTickets: number;
  dailyCoinGachaRemaining: number;
  pinomaruLevel: number;
  todayKey: string;
  ownedHouseItems: string[];
  ownedOutfits: string[];
  foods: Record<string, number>;
  hasWarmingEggs: boolean;
  onPullGacha: (
    pool: 'house' | 'outfit',
    count: 1 | 10,
    useTicket: boolean
  ) => GachaResultItem[] | null;
  onBuySelectShopItem: (kind: 'house' | 'outfit', itemId: string) => void;
  onBuyFood: (foodId: string, count?: number) => void;
  shinyBoostActive: boolean;
  onHostParty: (tier: 'tea' | 'sweets' | 'fes') => void;
  onBuyEggWarmer: () => void;
  onBuyShinyPowder: () => void;
}

export const GachaTab: React.FC<GachaTabProps> = ({
  coins,
  gachaTickets,
  dailyCoinGachaRemaining,
  pinomaruLevel,
  todayKey,
  ownedHouseItems,
  ownedOutfits,
  foods,
  hasWarmingEggs,
  onPullGacha,
  onBuySelectShopItem,
  onBuyFood,
  shinyBoostActive,
  onHostParty,
  onBuyEggWarmer,
  onBuyShinyPowder,
}) => {
  const [pool, setPool] = useState<'house' | 'outfit'>('house');
  const [payMode, setPayMode] = useState<'ticket' | 'coin'>(
    gachaTickets >= 1 ? 'ticket' : 'coin'
  );
  const [gachaResults, setGachaResults] = useState<GachaResultItem[] | null>(null);

  const selectShop = useMemo(
    () => getDailySelectShop(todayKey, pinomaruLevel),
    [pinomaruLevel, todayKey]
  );

  const unlockedPoolItems = useMemo(() => {
    return pool === 'house'
      ? ALL_HOUSE_ITEMS.filter((i) => i.price > 0 && (i.minPinomaruLevel ?? 1) <= pinomaruLevel)
      : OUTFITS.filter((o) => o.price > 0 && (o.minPinomaruLevel ?? 1) <= pinomaruLevel);
  }, [pinomaruLevel, pool]);

  const ownedInPoolCount = useMemo(() => {
    const ownedSet = new Set(pool === 'house' ? ownedHouseItems : ownedOutfits);
    return unlockedPoolItems.filter((i) => ownedSet.has(i.id)).length;
  }, [ownedHouseItems, ownedOutfits, pool, unlockedPoolItems]);

  const canPull1 =
    payMode === 'ticket'
      ? gachaTickets >= 1
      : coins >= 500 && dailyCoinGachaRemaining >= 1;
  const canPull10 =
    payMode === 'ticket'
      ? gachaTickets >= 10
      : coins >= 4500 && dailyCoinGachaRemaining >= 10;

  const nextUnlockLv = useMemo(() => {
    const lockedLevels = [...ALL_HOUSE_ITEMS, ...OUTFITS]
      .map((i) => i.minPinomaruLevel ?? 1)
      .filter((lv) => lv > pinomaruLevel);
    return lockedLevels.length > 0 ? Math.min(...lockedLevels) : null;
  }, [pinomaruLevel]);

  const handlePull = (count: 1 | 10, useTicket: boolean) => {
    const res = onPullGacha(pool, count, useTicket);
    if (res) setGachaResults(res);
  };

  return (
    <div className="space-y-3">
      {/* 🎰 Sound Orb Gacha Card */}
      <div className="rounded-3xl bg-gradient-to-b from-indigo-950 via-purple-900 to-fuchsia-900 border-2 border-amber-400/80 p-4 text-white shadow-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-black text-amber-200">
            <Sparkles className="w-4 h-4" />
            音の玉ガチャ
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-xs font-black flex items-center gap-1">
            <Ticket className="w-3.5 h-3.5" />
            チケ {gachaTickets}枚
          </span>
        </div>

        {/* Pool Switcher */}
        <div className="grid grid-cols-2 gap-1.5 bg-black/30 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setPool('house')}
            className={`py-2 rounded-xl text-xs font-black transition-all ${
              pool === 'house'
                ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-stone-950 shadow-xs'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            🏡 家具・お部屋ガチャ
          </button>
          <button
            type="button"
            onClick={() => setPool('outfit')}
            className={`py-2 rounded-xl text-xs font-black transition-all ${
              pool === 'outfit'
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-stone-950 shadow-xs'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            👗 ピノまる着せ替えガチャ
          </button>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 p-3 text-center space-y-1">
          <div className="text-3xl">{pool === 'house' ? '🏆🌈🎹💎' : '👑🎧🦋🎩'}</div>
          <div className="text-xs font-extrabold text-amber-100">
            所持中：{ownedInPoolCount} / {unlockedPoolItems.length}種（排出率 UR 8% / SR 20% / R 34%）
          </div>
          <div className="text-[10px] text-indigo-200 space-y-0.5">
            <div>
              本日のコインガチャ残り：<strong>{dailyCoinGachaRemaining} / 10回</strong>（チケは無制限！）
            </div>
            {nextUnlockLv && (
              <div className="text-amber-300 font-bold">
                🔒 ピノまる Lv.{nextUnlockLv} で新しい限定レアアイテムが解放！
              </div>
            )}
          </div>
        </div>

        {/* Ticket vs Coin Payment Toggle */}
        <div className="grid grid-cols-2 gap-1.5 bg-black/25 p-1 rounded-xl text-[11px] font-black">
          <button
            type="button"
            onClick={() => setPayMode('ticket')}
            className={`py-1 rounded-lg transition-all ${
              payMode === 'ticket'
                ? 'bg-emerald-400 text-stone-950'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            🎟️ チケで引く ({gachaTickets}枚)
          </button>
          <button
            type="button"
            onClick={() => setPayMode('coin')}
            className={`py-1 rounded-lg transition-all ${
              payMode === 'coin'
                ? 'bg-amber-400 text-stone-950'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            💰 コインで引く (残{dailyCoinGachaRemaining}回)
          </button>
        </div>

        {/* Pull Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!canPull1}
            onClick={() => handlePull(1, payMode === 'ticket')}
            className={`py-2.5 px-3 rounded-2xl font-black text-xs shadow-sm transition-all ${
              canPull1
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500 text-stone-950 active:scale-95'
                : 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
            }`}
          >
            <div>1回まわす</div>
            <div className="text-[10px] opacity-85">
              {payMode === 'ticket' ? '🎟️ チケ1枚' : '💰 500 G'}
            </div>
          </button>
          <button
            type="button"
            disabled={!canPull10}
            onClick={() => handlePull(10, payMode === 'ticket')}
            className={`py-2.5 px-3 rounded-2xl font-black text-xs shadow-sm transition-all ${
              canPull10
                ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 text-stone-950 active:scale-95'
                : 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
            }`}
          >
            <div>✨ 10連ガチャ！</div>
            <div className="text-[10px] opacity-85">
              {payMode === 'ticket' ? '🎟️ チケ10枚' : '💰 4,500 G（お得！）'}
            </div>
          </button>
        </div>
      </div>

      {/* 🛍️ Animal-Crossing Style Daily Select Shop */}
      <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-sm font-black text-stone-800 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            きょうのセレクトショップ
          </div>
          <span className="text-[10px] font-bold text-stone-500">{todayKey} 入荷</span>
        </div>

        <div className="space-y-1.5">
          {selectShop.houseItems.map((item) => {
            const owned = ownedHouseItems.includes(item.id);
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl">{item.emoji}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-stone-800 truncate">
                        {item.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black border ${
                          RARITY_STYLE[item.rarity].badgeClass
                        }`}
                      >
                        {item.rarity}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">{item.description}</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned || coins < item.price}
                  onClick={() => onBuySelectShopItem('house', item.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 ${
                    owned
                      ? 'bg-stone-200 text-stone-500'
                      : coins >= item.price
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white active:scale-95'
                        : 'bg-stone-200 text-stone-400'
                  }`}
                >
                  {owned ? '所持済み' : `${item.price.toLocaleString()}G`}
                </button>
              </div>
            );
          })}

          {selectShop.outfitItems.map((item) => {
            const owned = ownedOutfits.includes(item.id);
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-pink-50/70 border border-pink-200/80 p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-2xl">{item.emoji}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-stone-800 truncate">
                        {item.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black border ${
                          RARITY_STYLE[item.rarity].badgeClass
                        }`}
                      >
                        {item.rarity}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-500 truncate">ピノまる着せ替え衣装</div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={owned || coins < item.price}
                  onClick={() => onBuySelectShopItem('outfit', item.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black shrink-0 ${
                    owned
                      ? 'bg-stone-200 text-stone-500'
                      : coins >= item.price
                        ? 'bg-rose-500 hover:bg-rose-600 text-white active:scale-95'
                        : 'bg-stone-200 text-stone-400'
                  }`}
                >
                  {owned ? '所持済み' : `${item.price.toLocaleString()}G`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 🎉 Home Party & Egg Boosters (Fun Coin Sinks!) */}
      <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-amber-50 to-sky-50 border-2 border-amber-300 p-3.5 shadow-xs space-y-2.5">
        <div className="text-sm font-black text-stone-800 flex items-center gap-1.5">
          <span>🎉</span>
          ホームパーティー＆タマゴ応援グッズ
        </div>
        <p className="text-[10.5px] font-bold text-stone-600">
          たまったコインでお部屋パーティーを開いたり、キラ色違い精霊をねらおう！
        </p>

        {/* 3 Party Tiers */}
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'tea', emoji: '☕', label: 'お茶会', sub: '部屋全員+15', sub2: 'EXP+150', cost: 800 },
              { id: 'sweets', emoji: '🎂', label: 'スイーツ会', sub: '部屋全員+40', sub2: '卵+600pt', cost: 2500 },
              { id: 'fes', emoji: '🎇', label: '音楽フェス', sub: '部屋全員+100', sub2: '卵+1800pt', cost: 8000 },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={coins < p.cost}
              onClick={() => onHostParty(p.id)}
              className={`rounded-2xl border p-2 text-center transition-all ${
                coins >= p.cost
                  ? 'bg-white border-amber-300 hover:bg-amber-100/70 active:scale-95 shadow-2xs'
                  : 'bg-stone-100 border-stone-200 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="text-xl">{p.emoji}</div>
              <div className="text-[10.5px] font-black text-stone-800">{p.label}</div>
              <div className="text-[8.5px] font-bold text-rose-600">{p.sub}</div>
              <div className="text-[8.5px] font-bold text-emerald-700">{p.sub2}</div>
              <div className="mt-1 text-[9.5px] font-black text-amber-800 tabular-nums">
                {p.cost.toLocaleString()}G
              </div>
            </button>
          ))}
        </div>

        {/* Egg Boosters */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasWarmingEggs || coins < 1500}
            onClick={onBuyEggWarmer}
            className={`rounded-2xl border p-2.5 text-left transition-all ${
              hasWarmingEggs && coins >= 1500
                ? 'bg-white border-orange-300 hover:bg-orange-50 active:scale-95'
                : 'bg-stone-100 border-stone-200 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-xs font-black text-stone-800">🔥 ほっかほかカイロ</div>
            <div className="text-[9.5px] text-stone-500 mt-0.5">
              {hasWarmingEggs ? '全タマゴ +1,500pt' : '孵化待ちタマゴを先にかえしてね'}
            </div>
            <div className="text-[10.5px] font-black text-orange-700 mt-1">1,500 G</div>
          </button>

          <button
            type="button"
            disabled={shinyBoostActive || coins < 4000}
            onClick={onBuyShinyPowder}
            className={`rounded-2xl border p-2.5 text-left transition-all ${
              shinyBoostActive
                ? 'bg-gradient-to-r from-pink-100 to-amber-100 border-pink-400'
                : coins >= 4000
                  ? 'bg-white border-pink-300 hover:bg-pink-50 active:scale-95'
                  : 'bg-stone-100 border-stone-200 opacity-50 cursor-not-allowed'
            }`}
          >
            <div className="text-xs font-black text-stone-800">✨ キラキラの粉</div>
            <div className="text-[9.5px] text-stone-500 mt-0.5">
              {shinyBoostActive ? '🌟 発動中！次の孵化UP' : '次のタマゴ キラ＆高レアUP'}
            </div>
            <div className="text-[10.5px] font-black text-pink-700 mt-1">
              {shinyBoostActive ? 'セット済み' : '4,000 G'}
            </div>
          </button>
        </div>
      </div>

      {/* 🍰 Tomodachi Food & Sweets Shop */}
      <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-2.5">
        <div className="text-sm font-black text-stone-800 flex items-center gap-1.5">
          <Cookie className="w-4 h-4 text-rose-500" />
          おやつ・ごはん屋さん（なかよし度UP！）
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FOODS.map((food) => {
            const qty = foods[food.id] || 0;
            return (
              <div
                key={food.id}
                className="rounded-2xl bg-amber-50/60 border border-amber-200 p-2.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{food.emoji}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-stone-800 truncate">{food.name}</div>
                    <div className="text-[10px] text-stone-500">所持 {qty}個</div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={coins < food.price}
                    onClick={() => onBuyFood(food.id, 1)}
                    className={`flex-1 py-1.5 rounded-xl text-[10.5px] font-black ${
                      coins >= food.price
                        ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 active:scale-95'
                        : 'bg-stone-200 text-stone-400'
                    }`}
                  >
                    {food.price.toLocaleString()}G
                  </button>
                  <button
                    type="button"
                    disabled={coins < food.price * 5}
                    onClick={() => onBuyFood(food.id, 5)}
                    className={`px-2 py-1.5 rounded-xl text-[10px] font-black ${
                      coins >= food.price * 5
                        ? 'bg-rose-400 hover:bg-rose-500 text-white active:scale-95'
                        : 'bg-stone-200 text-stone-400'
                    }`}
                  >
                    ×5
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Gacha Result Modal */}
      {gachaResults && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setGachaResults(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-gradient-to-b from-indigo-950 via-purple-950 to-slate-900 border-2 border-amber-400 p-4 text-white space-y-3 max-h-[85dvh] overflow-y-auto shadow-2xl animate-bounce-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
                <Gift className="w-3.5 h-3.5" />
                ガチャ結果！
              </div>
            </div>

            <div className={`grid ${gachaResults.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
              {gachaResults.map((res, idx) => (
                <div
                  key={`${res.id}-${idx}`}
                  className={`rounded-2xl border p-2.5 flex items-center gap-2.5 ${
                    res.rarity === 'UR'
                      ? 'bg-gradient-to-r from-amber-500/30 via-pink-500/30 to-sky-500/30 border-amber-300'
                      : res.rarity === 'SR'
                        ? 'bg-purple-800/60 border-purple-400'
                        : 'bg-white/10 border-white/20'
                  }`}
                >
                  <span className="text-3xl">{res.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black border ${
                          RARITY_STYLE[res.rarity].badgeClass
                        }`}
                      >
                        {res.rarity}
                      </span>
                      {res.isNew ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                          NEW!
                        </span>
                      ) : (
                        <span className="text-[9px] text-amber-200 font-bold">
                          +{res.bonusCoins ?? 100}G & {res.bonusFoodEmoji}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-black truncate mt-0.5">{res.name}</div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setGachaResults(null)}
              className="w-full py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-sm font-black active:scale-95"
            >
              OK！
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
