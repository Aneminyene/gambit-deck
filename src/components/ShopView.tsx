import React from 'react';
import { ArrowRight, Check, Coins, HeartPulse, ShieldAlert, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARDS } from '../data/cards';
import { ENCOUNTERS } from '../data/encounters';
import { PersistentArmy } from '../types/game';
import { CardItem } from './CardItem';

const ARMY_SHOP: Array<{
  type: keyof PersistentArmy;
  name: string;
  symbol: string;
  cost: number;
  max: number;
}> = [
  { type: 'p', name: 'Pawn', symbol: '♙', cost: 15, max: 8 },
  { type: 'n', name: 'Knight', symbol: '♘', cost: 35, max: 2 },
  { type: 'b', name: 'Bishop', symbol: '♗', cost: 35, max: 2 },
  { type: 'r', name: 'Rook', symbol: '♖', cost: 50, max: 2 },
  { type: 'q', name: 'Queen', symbol: '♕', cost: 90, max: 1 },
];

export const ShopView: React.FC = () => {
  const {
    stage,
    gold,
    persistentArmy,
    shopOptions,
    shopDrafted,
    battleResultMessage,
    draftCard,
    revivePiece,
    proceedToNextStage,
  } = useGameStore();

  const nextEncounter = ENCOUNTERS[stage]; // stage is 1 or 2, so ENCOUNTERS[stage] is next

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col gap-6">
      {/* Header Banner */}
      <div className="brutal-panel p-5 flex flex-wrap items-center justify-between gap-4 bg-amber-300 text-black">
        <div>
          <div className="font-mono text-xs font-bold uppercase tracking-wider">
            STAGE {stage} CLEARED
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {battleResultMessage ?? 'Victory! Prepare for the next battle.'}
          </h2>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 border-2 border-black bg-white font-mono font-bold text-lg shadow-brutal-sm">
          <Coins className="w-5 h-5 text-amber-500" />
          <span>{gold} GOLD</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card Draft */}
        <div className="lg:col-span-7 brutal-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-rarity-rare" />
              <h3 className="text-lg font-bold uppercase">Draft 1 New Card</h3>
            </div>
            {shopDrafted && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black bg-board-sage text-white font-mono text-xs font-bold">
                <Check className="w-3.5 h-3.5" />
                CARD DRAFTED
              </span>
            )}
          </div>

          <div className="flex flex-wrap justify-center sm:justify-start gap-4">
            {shopOptions.map((cardId) => (
              <CardItem
                key={cardId}
                card={CARDS[cardId]}
                playable={!shopDrafted}
                disabledReason={shopDrafted ? 'PICKED' : undefined}
                onClick={() => {
                  if (!shopDrafted) draftCard(cardId);
                }}
              />
            ))}
          </div>
        </div>

        {/* Armory / Revive Lost Pieces */}
        <div className="lg:col-span-5 brutal-panel p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <HeartPulse className="w-5 h-5 text-rarity-boss" />
              <h3 className="text-lg font-bold uppercase">Armory & Revive</h3>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4">
              Restore fallen pieces or recruit Knights before your next match.
            </p>

            <div className="space-y-2.5">
              {ARMY_SHOP.map((item) => {
                const count = persistentArmy[item.type];
                const isMax = count >= item.max;
                const canAfford = gold >= item.cost;

                return (
                  <div
                    key={item.type}
                    className="flex items-center justify-between p-2.5 border-2 border-black bg-parchment dark:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl leading-none w-8 text-center">{item.symbol}</span>
                      <div>
                        <div className="font-bold text-sm">{item.name}</div>
                        <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                          Roster: {count} / {item.max}
                        </div>
                      </div>
                    </div>

                    <button
                      disabled={isMax || !canAfford}
                      onClick={() => revivePiece(item.type, item.cost)}
                      className="brutal-btn px-3 py-1.5 bg-white dark:bg-zinc-900 text-xs font-mono"
                    >
                      {isMax ? 'FULL' : `+1 (${item.cost}G)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next Encounter Preview */}
          {nextEncounter && (
            <div className="p-3.5 border-2 border-black bg-zinc-900 text-white">
              <div className="font-mono text-[11px] text-amber-400 uppercase font-bold">
                NEXT ENCOUNTER
              </div>
              <div className="font-bold text-base mt-0.5">{nextEncounter.name}</div>
              <div className="flex items-start gap-1.5 text-xs text-zinc-300 mt-1.5">
                <ShieldAlert className="w-4 h-4 text-rarity-boss shrink-0 mt-0.5" />
                <span>
                  <strong>{nextEncounter.passiveName}:</strong> {nextEncounter.passiveDescription}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={proceedToNextStage}
            className="brutal-btn w-full py-3.5 bg-board-sage text-white flex items-center justify-center gap-2 text-base"
          >
            <span>ENTER STAGE {stage + 1}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
