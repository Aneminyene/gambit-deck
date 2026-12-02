import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Flame,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { useGameStore } from '../store/gameStore';
import { ENCOUNTERS } from '../data/encounters';
import { CARDS } from '../data/cards';
import { ChessBoardPanel } from './ChessBoardPanel';
import { CardItem } from './CardItem';

export const BattleView: React.FC = () => {
  const {
    stage,
    fen,
    turn,
    phase,
    mana,
    maxMana,
    hand,
    drawPile,
    discardPile,
    targeting,
    extraMovePending,
    bloodlustActive,
    logs,
    selectCard,
    cancelTargeting,
    endCardPhase,
  } = useGameStore();

  const encounter = ENCOUNTERS[stage - 1];
  const inCheck = React.useMemo(() => {
    try {
      return new Chess(fen).inCheck();
    } catch {
      return false;
    }
  }, [fen]);

  const phaseBadge = () => {
    if (phase === 'CARD_PHASE') {
      return {
        label: '1. CARD PHASE',
        desc: 'Play tactical cards or proceed to move a chess piece.',
        bg: 'bg-rarity-rare text-white',
      };
    }
    if (phase === 'MOVE_PHASE') {
      return {
        label: extraMovePending ? '2. MOVE PHASE (TIME WARP!)' : '2. MOVE PHASE',
        desc: 'Drag or click a White piece to make 1 legal chess move.',
        bg: 'bg-board-sage text-white',
      };
    }
    return {
      label: '3. AI TURN',
      desc: `${encounter.name} is calculating...`,
      bg: 'bg-rarity-boss text-white',
    };
  };

  const pBadge = phaseBadge();

  return (
    <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT / CENTER COLUMN: Boss Banner + Chessboard + Hand */}
      <div className="lg:col-span-8 flex flex-col gap-5">
        {/* Enemy Boss Header */}
        <div className="brutal-panel p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 border-2 border-black ${
                encounter.difficulty === 'Boss'
                  ? 'bg-rarity-boss text-white'
                  : encounter.difficulty === 'Medium'
                  ? 'bg-rarity-legendary text-black'
                  : 'bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white'
              }`}
            >
              {encounter.difficulty === 'Boss' ? (
                <Skull className="w-6 h-6" />
              ) : (
                <Swords className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-lg sm:text-xl leading-none">{encounter.name}</h2>
                <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 border border-black bg-parchment dark:bg-zinc-800">
                  {encounter.difficulty}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">{encounter.subtitle}</p>
            </div>
          </div>

          {/* Boss Passive Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 border-2 border-black bg-parchment dark:bg-zinc-800 max-w-md">
            <ShieldAlert
              className={`w-4 h-4 shrink-0 ${
                encounter.passiveId === 'none' ? 'text-zinc-500' : 'text-rarity-boss'
              }`}
            />
            <div className="text-xs leading-tight">
              <span className="font-bold uppercase">{encounter.passiveName}: </span>
              <span className="text-zinc-700 dark:text-zinc-300">{encounter.passiveDescription}</span>
            </div>
          </div>
        </div>

        {/* Check Alert */}
        {inCheck && phase !== 'AI_TURN' && (
          <div className="border-2 border-black bg-rarity-boss text-white px-4 py-2 font-bold text-sm flex items-center gap-2 shadow-brutal-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>YOUR KING IS IN CHECK! Resolve Check using cards or your chess move.</span>
          </div>
        )}

        {/* Targeting Banner */}
        {targeting && (
          <div className="border-2 border-black bg-rarity-rare text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-brutal">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                Targeting {CARDS[targeting.cardId].name} (Step {targeting.step}):{' '}
                {CARDS[targeting.cardId].targetHint}
              </span>
            </div>
            <button
              onClick={cancelTargeting}
              className="brutal-btn px-2.5 py-1 bg-white text-black text-xs flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              CANCEL
            </button>
          </div>
        )}

        {/* Chessboard */}
        <ChessBoardPanel />

        {/* Player Hand */}
        <div className="brutal-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-3">
              <span className="font-bold uppercase text-sm tracking-wide">Your Hand</span>
              <span className="font-mono text-xs px-2 py-0.5 border border-black bg-parchment dark:bg-zinc-800">
                DRAW: {drawPile.length} | DISCARD: {discardPile.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>
                MANA: {mana}/{maxMana}
              </span>
            </div>
          </div>

          {hand.length === 0 ? (
            <div className="py-8 text-center font-mono text-sm text-zinc-500 border-2 border-dashed border-zinc-400 dark:border-zinc-700">
              Hand is empty. Proceed to MOVE PHASE.
            </div>
          ) : (
            <div className="flex flex-wrap justify-center sm:justify-start gap-3">
              {hand.map((inst) => {
                const def = CARDS[inst.cardId];
                const canAfford = mana >= def.cost;
                const isCardPhase = phase === 'CARD_PHASE';
                const isSelected = targeting?.cardInstanceId === inst.instanceId;
                const playable = isCardPhase && canAfford;
                const disabledReason = !isCardPhase
                  ? 'MOVE PHASE'
                  : !canAfford
                  ? 'NO MANA'
                  : undefined;

                return (
                  <CardItem
                    key={inst.instanceId}
                    card={def}
                    playable={playable}
                    selected={isSelected}
                    disabledReason={disabledReason}
                    onClick={() => {
                      if (playable || isSelected) {
                        selectCard(inst.instanceId);
                      }
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Turn State Machine + Active Buffs + Battle Log */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {/* Turn & Phase Controller */}
        <div className="brutal-panel p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase px-2 py-1 border border-black bg-parchment dark:bg-zinc-800">
              TURN {String(turn).padStart(2, '0')}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.max(maxMana, mana) }).map((_, i) => (
                <div
                  key={i}
                  className={`w-5 h-5 border-2 border-black font-mono text-[10px] font-bold flex items-center justify-center ${
                    i < mana
                      ? 'bg-amber-300 text-black shadow-[1px_1px_0px_#000]'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {i < mana ? '⚡' : ''}
                </div>
              ))}
            </div>
          </div>

          <div className={`p-3 border-2 border-black ${pBadge.bg}`}>
            <div className="font-mono text-sm font-extrabold tracking-wide">{pBadge.label}</div>
            <p className="text-xs mt-1 opacity-95">{pBadge.desc}</p>
          </div>

          {/* Active Buffs */}
          {(bloodlustActive || extraMovePending) && (
            <div className="flex flex-wrap gap-2">
              {bloodlustActive && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black bg-rarity-boss text-white font-mono text-xs font-bold">
                  <Flame className="w-3.5 h-3.5" />
                  BLOODLUST READY
                </span>
              )}
              {extraMovePending && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-black bg-rarity-legendary text-black font-mono text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  TIME WARP (+1 MOVE)
                </span>
              )}
            </div>
          )}

          {phase === 'CARD_PHASE' && (
            <button
              onClick={endCardPhase}
              className="brutal-btn w-full py-3 px-4 bg-amber-300 text-black flex items-center justify-center gap-2 text-sm"
            >
              <span>END CARD PHASE — MOVE PIECE</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Battle Log */}
        <div className="brutal-panel p-4 flex flex-col h-[340px]">
          <div className="flex items-center justify-between pb-2 mb-2 border-b-2 border-black dark:border-zinc-700">
            <span className="font-bold uppercase text-xs tracking-wider">Tactical Log</span>
            <span className="font-mono text-[10px] text-zinc-500">FEN / MOVES</span>
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
            {[...logs].reverse().map((entry) => {
              const badgeColor =
                entry.actor === 'PLAYER'
                  ? 'bg-board-sage text-white'
                  : entry.actor === 'CARD'
                  ? 'bg-rarity-rare text-white'
                  : entry.actor === 'BOSS'
                  ? 'bg-rarity-boss text-white'
                  : 'bg-zinc-800 text-white';

              return (
                <div
                  key={entry.id}
                  className="p-2 border border-black/30 dark:border-zinc-700 bg-parchment/60 dark:bg-zinc-800/70 flex items-start gap-2"
                >
                  <span className={`px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${badgeColor}`}>
                    T{entry.turn} {entry.actor}
                  </span>
                  <span className="leading-snug break-words">{entry.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
