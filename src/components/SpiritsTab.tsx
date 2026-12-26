import React, { useState } from 'react';
import { Check, Cookie, Heart, Home, Pencil, Sparkles, Star } from 'lucide-react';
import { FOOD_MAP, FOODS } from '../data/houseCatalog';
import {
  AFFINITY_LABEL,
  RARITY_STYLE,
  SPIRIT_SPECIES,
  SpiritSpecies,
} from '../data/spiritsCatalog';
import { playSfx } from '../lib/sfx';
import { OwnedSpirit } from '../types/game';
import { SpiritArt } from './SpiritArt';

interface SpiritsTabProps {
  spirits: Record<string, OwnedSpirit>;
  roomSpirits: string[];
  foods: Record<string, number>;
  onToggleRoomSpirit: (speciesId: string) => void;
  onRenameSpirit: (speciesId: string, nickname: string) => void;
  onFeedResident: (
    target: 'pinomaru' | string,
    foodId: string
  ) => { isFavorite: boolean; gain: number } | null;
}

export const SpiritsTab: React.FC<SpiritsTabProps> = ({
  spirits,
  roomSpirits,
  foods,
  onToggleRoomSpirit,
  onRenameSpirit,
  onFeedResident,
}) => {
  const [selectedSpecies, setSelectedSpecies] = useState<SpiritSpecies | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [modalBubble, setModalBubble] = useState<string | null>(null);

  const ownedCount = Object.keys(spirits).length;
  const shinyCount = Object.values(spirits).filter((s) => s.isShiny).length;
  const maxStarCount = Object.values(spirits).filter((s) => s.stars >= 5).length;

  const selectedOwned = selectedSpecies ? spirits[selectedSpecies.id] : null;

  return (
    <div className="space-y-3">
      {/* Collection Progress Header */}
      <div className="rounded-2xl bg-white/92 border border-amber-200 p-3.5 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-sm font-black text-stone-800 flex items-center gap-1.5">
            <span>🐾</span>
            おんぷ精霊コレクション
          </div>
          <span className="text-xs font-black text-emerald-700 tabular-nums">
            {ownedCount} / {SPIRIT_SPECIES.length} 種
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 py-1.5">
            <div className="text-emerald-700">お部屋メンバー</div>
            <div className="text-sm font-black text-emerald-950">{roomSpirits.length} / 5匹</div>
          </div>
          <div className="rounded-xl bg-pink-50 border border-pink-200 py-1.5">
            <div className="text-pink-700">✨ キラ色違い</div>
            <div className="text-sm font-black text-pink-950">{shinyCount}匹</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 py-1.5">
            <div className="text-amber-700">★5 MAX</div>
            <div className="text-sm font-black text-amber-950">{maxStarCount}匹</div>
          </div>
        </div>
        <p className="text-[10.5px] text-stone-500">
          お部屋に出した精霊は、演奏時の音符コイン獲得量をアップしてくれます！タップで名前変更＆おやつ♪
        </p>
      </div>

      {/* Spirit Grid */}
      <div className="grid grid-cols-3 gap-2">
        {SPIRIT_SPECIES.map((spec) => {
          const owned = spirits[spec.id];
          const inRoom = roomSpirits.includes(spec.id);
          const rStyle = RARITY_STYLE[spec.rarity];

          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => {
                setSelectedSpecies(spec);
                setEditingName(false);
                setModalBubble(null);
                if (owned) setDraftName(owned.nickname);
              }}
              className={`relative rounded-2xl border-2 p-2 flex flex-col items-center text-center transition-all active:scale-95 ${
                owned
                  ? inRoom
                    ? 'bg-gradient-to-b from-amber-50 to-emerald-50 border-emerald-400 shadow-xs'
                    : `bg-white/95 ${rStyle.borderClass}`
                  : 'bg-stone-100/80 border-stone-200 opacity-75'
              }`}
            >
              {inRoom && (
                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[8px] font-black">
                  お部屋
                </span>
              )}
              <span
                className={`absolute top-1 right-1 px-1.5 py-0.5 rounded-full text-[8px] font-black border ${rStyle.badgeClass}`}
              >
                {spec.rarity}
              </span>

              <div className={`mt-2 ${owned ? '' : 'brightness-0 opacity-20'}`}>
                <SpiritArt species={spec} isShiny={owned?.isShiny} size={56} />
              </div>

              <div className="text-[10.5px] font-black text-stone-800 truncate w-full mt-1">
                {owned ? owned.nickname : '？？？'}
              </div>

              {owned ? (
                <div className="flex items-center justify-center gap-1 mt-0.5 text-[9px] font-bold">
                  <span className="text-amber-500">{'★'.repeat(owned.stars)}</span>
                  <span className="text-rose-500 flex items-center">
                    <Heart className="w-2.5 h-2.5 fill-rose-500 mr-0.5" />
                    {Math.floor(owned.friendship / 100) + 1}
                  </span>
                </div>
              ) : (
                <div className="text-[8.5px] font-bold text-stone-400 mt-0.5 truncate w-full">
                  {AFFINITY_LABEL[spec.affinity].replace(/^[^\s]+\s/, '')}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Spirit Detail & Tomodachi Interaction Modal */}
      {selectedSpecies && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
          onClick={() => setSelectedSpecies(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-amber-50 border-2 border-amber-300 p-4 space-y-3 max-h-[86dvh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                  RARITY_STYLE[selectedSpecies.rarity].badgeClass
                }`}
              >
                {selectedSpecies.rarity} ・ {AFFINITY_LABEL[selectedSpecies.affinity]}
              </span>
              <button
                type="button"
                onClick={() => setSelectedSpecies(null)}
                className="px-2.5 py-1 rounded-full bg-amber-200 text-xs font-bold text-stone-700"
              >
                閉じる
              </button>
            </div>

            {selectedOwned ? (
              <>
                <div className="flex items-center gap-3 bg-white rounded-2xl p-3 border border-amber-200">
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('pet');
                      const line =
                        selectedSpecies.speeches[
                          Math.floor(Math.random() * selectedSpecies.speeches.length)
                        ];
                      setModalBubble(line);
                    }}
                    className="shrink-0 active:scale-95 transition-transform"
                    title="タップでおしゃべり"
                  >
                    <SpiritArt
                      species={selectedSpecies}
                      isShiny={selectedOwned.isShiny}
                      size={76}
                      bouncing
                    />
                  </button>
                  <div className="flex-1 min-w-0 space-y-1">
                    {editingName ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={draftName}
                          maxLength={12}
                          onChange={(e) => setDraftName(e.target.value)}
                          className="w-full rounded-lg border border-amber-400 px-2 py-1 text-xs font-bold bg-amber-50"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onRenameSpirit(selectedSpecies.id, draftName);
                            setEditingName(false);
                          }}
                          className="p-1.5 rounded-lg bg-emerald-500 text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-base font-black text-stone-800 truncate">
                          {selectedOwned.nickname}
                        </h3>
                        {selectedOwned.nickname !== selectedSpecies.name && (
                          <span className="text-[10px] font-bold text-stone-400">
                            ({selectedSpecies.name})
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setDraftName(selectedOwned.nickname);
                            setEditingName(true);
                          }}
                          className="p-1 rounded-lg bg-amber-100 text-stone-600 hover:bg-amber-200"
                          title="なまえを変更"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <div className="text-[11px] font-bold text-stone-500">
                      性格：{selectedSpecies.personality} ・ 大好物：
                      {FOOD_MAP[selectedSpecies.favoriteFoodId]?.emoji}{' '}
                      {FOOD_MAP[selectedSpecies.favoriteFoodId]?.name}
                    </div>
                    <div className="flex items-center gap-2 text-xs font-black flex-wrap">
                      <span className="text-amber-500 flex items-center gap-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />★{selectedOwned.stars}/5
                      </span>
                      <span className="text-emerald-700 text-[10.5px]">
                        コイン+{RARITY_STYLE[selectedSpecies.rarity].coinBonus + (selectedOwned.stars - 1) * 3}%
                      </span>
                      <span className="text-rose-600 flex items-center gap-0.5">
                        <Heart className="w-3.5 h-3.5 fill-rose-500" />
                        なかよし Lv.{Math.floor(selectedOwned.friendship / 100) + 1}
                      </span>
                      {selectedOwned.isShiny && (
                        <span className="text-pink-600 flex items-center gap-0.5">
                          <Sparkles className="w-3 h-3" /> キラ
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Encyclopedia Description + Live Speech Bubble */}
                <div className="rounded-2xl bg-white/80 border border-amber-200 px-3 py-2 text-[11px] font-bold text-stone-700 space-y-1">
                  <div>📖 {selectedSpecies.description}</div>
                  {modalBubble && (
                    <div className="rounded-xl bg-amber-100/90 text-amber-950 px-2.5 py-1.5 font-extrabold animate-bounce-in">
                      💬 「{modalBubble}」
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleRoomSpirit(selectedSpecies.id)}
                  className={`w-full py-2.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 shadow-xs active:scale-95 ${
                    roomSpirits.includes(selectedSpecies.id)
                      ? 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                      : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  }`}
                >
                  <Home className="w-4 h-4" />
                  {roomSpirits.includes(selectedSpecies.id)
                    ? 'お部屋からひっこめる'
                    : 'お部屋メンバーに招待する！（コインUP）'}
                </button>

                {/* Quick Feed */}
                <div className="space-y-1.5">
                  <div className="text-xs font-black text-stone-700 flex items-center gap-1">
                    <Cookie className="w-3.5 h-3.5 text-rose-500" />
                    おやつをあげて仲良くなろう！
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FOODS.map((food) => {
                      const qty = foods[food.id] || 0;
                      const isFav = selectedSpecies.favoriteFoodId === food.id;
                      return (
                        <button
                          key={food.id}
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => {
                            const res = onFeedResident(selectedSpecies.id, food.id);
                            if (res) {
                              setModalBubble(
                                res.isFavorite
                                  ? `うわ〜っ！${food.name}だいすき！！😍 (+${res.gain})`
                                  : `${food.name}おいしい〜！ありがとう😋 (+${res.gain})`
                              );
                            }
                          }}
                          className={`rounded-xl border p-1.5 text-center transition-all ${
                            qty > 0
                              ? isFav
                                ? 'bg-rose-50 border-rose-300 hover:bg-rose-100 active:scale-95'
                                : 'bg-white border-amber-200 hover:bg-amber-100/70 active:scale-95'
                              : 'bg-stone-100 border-stone-200 opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <div className="text-xl">{food.emoji}</div>
                          <div className="text-[9.5px] font-extrabold truncate">{food.name}</div>
                          <div className="text-[9px] font-bold text-stone-500">
                            {qty}個 {isFav ? '❤️' : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center space-y-2">
                <div className="flex justify-center brightness-0 opacity-25">
                  <SpiritArt species={selectedSpecies} size={84} />
                </div>
                <div className="text-sm font-black text-stone-700">まだ出会っていません</div>
                <p className="text-xs text-stone-500">
                  ヒント：<strong>{AFFINITY_LABEL[selectedSpecies.affinity]}</strong> の演奏で音のタマゴをあたためると出会いやすいよ！
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
