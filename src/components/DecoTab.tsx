import React, { useState } from 'react';
import { Hammer, Home, Shirt, Sparkles } from 'lucide-react';
import {
  FLOORS,
  FURNITURES,
  HOUSE_ITEM_MAP,
  OUTFITS,
  WALLPAPERS,
} from '../data/houseCatalog';
import { RARITY_STYLE } from '../data/spiritsCatalog';
import { ROOM_UPGRADE_TIERS } from '../lib/gameEngine';
import { MascotProgressInfo } from '../lib/mascot';
import { PinomaruOutfit, RoomConfig } from '../types/game';
import { MascotArt } from './MascotArt';

interface DecoTabProps {
  coins: number;
  mascotProgress: MascotProgressInfo;
  roomLevel: number;
  roomConfig: RoomConfig;
  pinomaruOutfit: PinomaruOutfit;
  ownedHouseItems: string[];
  ownedOutfits: string[];
  onSetWallpaper: (id: string) => void;
  onSetFloor: (id: string) => void;
  onSetFurniture: (slotIndex: number, id: string | null) => void;
  onUpgradeRoom: () => void;
  onSetOutfitSlot: (slot: 'hat' | 'face' | 'body', id: string | null) => void;
  onGoToGacha: () => void;
}

export const DecoTab: React.FC<DecoTabProps> = ({
  coins,
  mascotProgress,
  roomLevel,
  roomConfig,
  pinomaruOutfit,
  ownedHouseItems,
  ownedOutfits,
  onSetWallpaper,
  onSetFloor,
  onSetFurniture,
  onUpgradeRoom,
  onSetOutfitSlot,
  onGoToGacha,
}) => {
  const [subTab, setSubTab] = useState<'furniture' | 'wallfloor' | 'outfit'>('furniture');
  const [activeSlot, setActiveSlot] = useState<number>(0);

  const ownedHouseSet = new Set(ownedHouseItems);
  const ownedOutfitSet = new Set(ownedOutfits);

  const curTier = ROOM_UPGRADE_TIERS.find((t) => t.level === roomLevel) || ROOM_UPGRADE_TIERS[0];
  const nextTier = ROOM_UPGRADE_TIERS.find((t) => t.level === roomLevel + 1) || null;

  const wallpaper = HOUSE_ITEM_MAP[roomConfig.wallpaperId] || WALLPAPERS[0];
  const floor = HOUSE_ITEM_MAP[roomConfig.floorId] || FLOORS[0];

  return (
    <div className="space-y-3">
      {/* Live Room & Pinomaru Preview */}
      <div className="rounded-3xl border-2 border-amber-300 overflow-hidden shadow-sm">
        <div
          className={`bg-gradient-to-b ${wallpaper.bgClass || 'from-amber-100 to-emerald-50'} px-3 py-3 flex flex-wrap items-end justify-center gap-2 min-h-[78px]`}
        >
          {roomConfig.slots.slice(0, curTier.slots).map((fid, idx) => {
            const item = fid ? HOUSE_ITEM_MAP[fid] : null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSubTab('furniture');
                  setActiveSlot(idx);
                }}
                className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-xl transition-all ${
                  subTab === 'furniture' && activeSlot === idx
                    ? 'border-rose-500 bg-white/90 scale-110 shadow-sm'
                    : 'border-white/60 bg-white/45'
                }`}
              >
                {item ? item.emoji : <span className="text-[10px] text-stone-500 font-black">{idx + 1}</span>}
              </button>
            );
          })}
        </div>
        <div
          className={`bg-gradient-to-b ${floor.bgClass || 'from-amber-200 to-amber-300'} py-2 flex items-center justify-center gap-3 border-t border-black/10`}
        >
          <MascotArt
            stage={mascotProgress.stage.stage}
            mood="happy"
            size={68}
            outfit={pinomaruOutfit}
          />
          <div className="text-xs font-black text-stone-800 bg-white/80 rounded-2xl px-3 py-1.5 shadow-2xs">
            <div>{curTier.name}</div>
            <div className="text-[10px] font-bold text-stone-500">
              壁紙: {wallpaper.name}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-tab Selector */}
      <div className="grid grid-cols-3 gap-1.5 bg-white/90 p-1 rounded-2xl border border-amber-200">
        <button
          type="button"
          onClick={() => setSubTab('furniture')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 ${
            subTab === 'furniture' ? 'bg-emerald-500 text-white' : 'text-stone-600'
          }`}
        >
          <Home className="w-3.5 h-3.5" /> 家具配置
        </button>
        <button
          type="button"
          onClick={() => setSubTab('wallfloor')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 ${
            subTab === 'wallfloor' ? 'bg-sky-500 text-white' : 'text-stone-600'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> 壁紙・床
        </button>
        <button
          type="button"
          onClick={() => setSubTab('outfit')}
          className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 ${
            subTab === 'outfit' ? 'bg-rose-500 text-white' : 'text-stone-600'
          }`}
        >
          <Shirt className="w-3.5 h-3.5" /> 着せ替え
        </button>
      </div>

      {/* 1. Furniture Placement + Room Expansion */}
      {subTab === 'furniture' && (
        <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-stone-800">
              枠 #{activeSlot + 1} に置く家具を選んでね（所持 {FURNITURES.filter((f) => ownedHouseSet.has(f.id)).length}/{FURNITURES.length}）
            </span>
            <button
              type="button"
              onClick={() => onSetFurniture(activeSlot, null)}
              className="px-2.5 py-1 rounded-lg bg-stone-200 text-[10px] font-black text-stone-700"
            >
              はずす
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {FURNITURES.filter((f) => ownedHouseSet.has(f.id)).map((f) => {
              const selected = roomConfig.slots[activeSlot] === f.id;
              const placedElsewhere = roomConfig.slots
                .slice(0, curTier.slots)
                .some((sid, idx) => idx !== activeSlot && sid === f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSetFurniture(activeSlot, f.id)}
                  className={`relative rounded-xl border-2 p-2 text-center transition-all active:scale-95 ${
                    selected
                      ? 'bg-emerald-50 border-emerald-500'
                      : 'bg-amber-50/50 border-amber-200'
                  }`}
                >
                  {(selected || placedElsewhere) && (
                    <span className="absolute top-0.5 right-0.5 px-1 rounded bg-emerald-500 text-white text-[7.5px] font-black">
                      {selected ? '選択中' : '配置中'}
                    </span>
                  )}
                  <div className="text-2xl">{f.emoji}</div>
                  <div className="text-[10px] font-extrabold text-stone-800 truncate mt-0.5">
                    {f.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Room Upgrade (Animal Crossing Home Expansion!) */}
          {nextTier && (
            <div className="pt-2 border-t border-amber-200">
              {(() => {
                const lvOk = mascotProgress.level >= nextTier.minPinomaruLevel;
                const canUpgrade = lvOk && coins >= nextTier.cost;
                return (
                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={onUpgradeRoom}
                    className={`w-full py-2.5 px-3 rounded-2xl text-xs font-black flex items-center justify-between gap-2 ${
                      canUpgrade
                        ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-stone-950 shadow-xs active:scale-95'
                        : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Hammer className="w-4 h-4" />
                      増築：{nextTier.name}（家具{nextTier.slots}枠）
                    </span>
                    <span className="tabular-nums text-right">
                      {!lvOk
                        ? `🔒 Lv.${nextTier.minPinomaruLevel}〜`
                        : `${nextTier.cost.toLocaleString()} G`}
                    </span>
                  </button>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {/* 2. Wallpapers & Floors */}
      {subTab === 'wallfloor' && (
        <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 space-y-3">
          <div className="space-y-1.5">
            <div className="text-xs font-black text-stone-800">壁紙</div>
            <div className="grid grid-cols-2 gap-1.5">
              {WALLPAPERS.filter((w) => ownedHouseSet.has(w.id)).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSetWallpaper(w.id)}
                  className={`rounded-xl border-2 p-2 flex items-center gap-2 text-left ${
                    roomConfig.wallpaperId === w.id
                      ? 'border-sky-500 bg-sky-50'
                      : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <span className="text-xl">{w.emoji}</span>
                  <span className="text-[11px] font-extrabold text-stone-800 truncate">
                    {w.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-black text-stone-800">床</div>
            <div className="grid grid-cols-2 gap-1.5">
              {FLOORS.filter((fl) => ownedHouseSet.has(fl.id)).map((fl) => (
                <button
                  key={fl.id}
                  type="button"
                  onClick={() => onSetFloor(fl.id)}
                  className={`rounded-xl border-2 p-2 flex items-center gap-2 text-left ${
                    roomConfig.floorId === fl.id
                      ? 'border-sky-500 bg-sky-50'
                      : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <span className="text-xl">{fl.emoji}</span>
                  <span className="text-[11px] font-extrabold text-stone-800 truncate">
                    {fl.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Pinomaru Dress-Up Outfits */}
      {subTab === 'outfit' && (
        <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 space-y-3">
          {(
            [
              { slot: 'hat', label: '🎩 あたま（帽子・リボン）', cur: pinomaruOutfit.hatId },
              { slot: 'face', label: '👓 かお（メガネ・ほっぺ）', cur: pinomaruOutfit.faceId },
              { slot: 'body', label: '🧣 からだ（マント・小物）', cur: pinomaruOutfit.bodyId },
            ] as const
          ).map((sec) => {
            const items = OUTFITS.filter((o) => o.slot === sec.slot && ownedOutfitSet.has(o.id));
            return (
              <div key={sec.slot} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-stone-800">{sec.label}</span>
                  {sec.cur && (
                    <button
                      type="button"
                      onClick={() => onSetOutfitSlot(sec.slot, null)}
                      className="text-[10px] font-bold text-rose-600"
                    >
                      はずす
                    </button>
                  )}
                </div>
                {items.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50/80 border border-amber-200 px-3 py-2">
                    <span className="text-[10.5px] font-bold text-stone-500">
                      まだ持っていません
                    </span>
                    <button
                      type="button"
                      onClick={onGoToGacha}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-black active:scale-95"
                    >
                      ガチャへ →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {items.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => onSetOutfitSlot(sec.slot, sec.cur === o.id ? null : o.id)}
                        className={`rounded-xl border-2 p-2 text-center ${
                          sec.cur === o.id
                            ? 'bg-rose-50 border-rose-500'
                            : 'bg-amber-50/50 border-amber-200'
                        }`}
                      >
                        <div className="text-2xl">{o.emoji}</div>
                        <div className="text-[9.5px] font-extrabold truncate">{o.name}</div>
                        <span
                          className={`inline-block mt-0.5 px-1 rounded text-[8px] font-black border ${
                            RARITY_STYLE[o.rarity].badgeClass
                          }`}
                        >
                          {o.rarity}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
