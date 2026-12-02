import React from 'react';
import { Crown, Play, Shield, Sparkles, Swords } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export const TitleScreen: React.FC = () => {
  const { startNewRun } = useGameStore();

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16">
      <div className="brutal-panel p-6 sm:p-10 bg-white dark:bg-zinc-900">
        <div className="inline-flex items-center gap-2 px-3 py-1 border-2 border-black bg-amber-300 text-black font-mono text-xs font-bold mb-5 shadow-brutal-sm">
          <Sparkles className="w-4 h-4" />
          <span>ROGUELIKE DECKBUILDER × TACTICAL CHESS</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-none mb-4">
          GAMBIT DECK
        </h1>
        <p className="text-base sm:text-lg text-zinc-700 dark:text-zinc-300 max-w-2xl mb-8">
          Command a persistent chess army across 3 escalating encounters. Cast rule-breaking
          tactical spells, freeze enemy threats, summon boulders, and outmaneuver{' '}
          <span className="font-bold text-rarity-boss">The Grand Inquisitor</span>.
        </p>

        {/* 3 Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="p-4 border-2 border-black bg-parchment dark:bg-zinc-800 shadow-brutal-sm">
            <div className="flex items-center gap-2 font-bold mb-1.5">
              <Swords className="w-5 h-5 text-rarity-rare" />
              <span>2-Phase Turns</span>
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Spend 3 Mana in your <strong>CARD PHASE</strong> to warp the board, then execute 1
              legal chess move in your <strong>MOVE PHASE</strong>.
            </p>
          </div>

          <div className="p-4 border-2 border-black bg-parchment dark:bg-zinc-800 shadow-brutal-sm">
            <div className="flex items-center gap-2 font-bold mb-1.5">
              <Shield className="w-5 h-5 text-board-sage" />
              <span>Persistent Army</span>
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              You start without Knights. Pieces lost in battle stay lost until you spend Gold to
              revive or recruit them at the Shop.
            </p>
          </div>

          <div className="p-4 border-2 border-black bg-parchment dark:bg-zinc-800 shadow-brutal-sm">
            <div className="flex items-center gap-2 font-bold mb-1.5">
              <Crown className="w-5 h-5 text-rarity-legendary" />
              <span>3-Stage Gauntlet</span>
            </div>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Conquer <strong>The Militia</strong>, <strong>The Iron Phalanx</strong>, and{' '}
              <strong>The Grand Inquisitor</strong> to win the run.
            </p>
          </div>
        </div>

        <button
          onClick={startNewRun}
          className="brutal-btn px-8 py-4 bg-board-sage text-white text-lg flex items-center gap-3"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>START NEW RUN</span>
        </button>
      </div>
    </div>
  );
};
