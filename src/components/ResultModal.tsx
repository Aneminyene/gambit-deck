import React from 'react';
import { RotateCcw, Skull, Trophy } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

export const ResultModal: React.FC = () => {
  const { screen, stage, gold, masterDeck, battleResultMessage, startNewRun, returnToTitle } =
    useGameStore();

  if (screen !== 'VICTORY' && screen !== 'DEFEAT') return null;

  const isVictory = screen === 'VICTORY';

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="brutal-panel p-8 text-center">
        <div
          className={`w-16 h-16 mx-auto mb-5 border-2 border-black flex items-center justify-center shadow-brutal-sm ${
            isVictory ? 'bg-amber-300 text-black' : 'bg-rarity-boss text-white'
          }`}
        >
          {isVictory ? <Trophy className="w-9 h-9" /> : <Skull className="w-9 h-9" />}
        </div>

        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">
          {isVictory ? 'ACT 1 CONQUERED!' : 'DEFEAT'}
        </h2>
        <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 mb-6">
          {battleResultMessage}
        </p>

        <div className="grid grid-cols-3 gap-3 mb-8 font-mono">
          <div className="p-3 border-2 border-black bg-parchment dark:bg-zinc-800">
            <div className="text-[11px] text-zinc-500">STAGE</div>
            <div className="text-lg font-bold">{stage}/3</div>
          </div>
          <div className="p-3 border-2 border-black bg-parchment dark:bg-zinc-800">
            <div className="text-[11px] text-zinc-500">GOLD</div>
            <div className="text-lg font-bold">{gold}G</div>
          </div>
          <div className="p-3 border-2 border-black bg-parchment dark:bg-zinc-800">
            <div className="text-[11px] text-zinc-500">DECK SIZE</div>
            <div className="text-lg font-bold">{masterDeck.length}</div>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={startNewRun}
            className="brutal-btn px-6 py-3 bg-board-sage text-white flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>PLAY AGAIN</span>
          </button>
          <button
            onClick={returnToTitle}
            className="brutal-btn px-6 py-3 bg-white dark:bg-zinc-800"
          >
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
