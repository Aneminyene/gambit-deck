import React from 'react';
import { Coins, Crown, Layers, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

interface TopBarProps {
  onOpenDeck: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenDeck }) => {
  const {
    darkMode,
    muted,
    screen,
    stage,
    gold,
    masterDeck,
    toggleDarkMode,
    toggleMute,
    startNewRun,
  } = useGameStore();

  return (
    <header className="w-full border-b-2 border-black dark:border-zinc-950 bg-white dark:bg-zinc-900 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand + Stage Tracker */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-black text-white px-3 py-1.5 border-2 border-black shadow-brutal-sm">
            <Crown className="w-4 h-4 text-amber-400" />
            <span className="font-bold tracking-tight text-sm sm:text-base">GAMBIT DECK</span>
          </div>

          {screen !== 'TITLE' && (
            <div className="hidden md:flex items-center gap-1.5 font-mono text-xs font-bold">
              {[1, 2, 3].map((s) => {
                const active = stage === s;
                const cleared = stage > s || screen === 'VICTORY';
                return (
                  <div
                    key={s}
                    className={`px-2.5 py-1 border-2 border-black transition-colors ${
                      active
                        ? 'bg-amber-400 text-black shadow-brutal-sm'
                        : cleared
                        ? 'bg-board-sage text-white'
                        : 'bg-parchment dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    STG {s}
                    {s === 3 ? ' BOSS' : ''}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {screen !== 'TITLE' && (
            <>
              <div
                className="flex items-center gap-1.5 px-3 py-1.5 border-2 border-black bg-amber-300 text-black font-mono text-xs sm:text-sm font-bold shadow-brutal-sm"
                title="Gold"
              >
                <Coins className="w-4 h-4" />
                <span>{gold}G</span>
              </div>

              <button
                onClick={onOpenDeck}
                className="brutal-btn flex items-center gap-1.5 px-3 py-1.5 bg-parchment dark:bg-zinc-800 text-xs sm:text-sm"
                title="View Master Deck"
              >
                <Layers className="w-4 h-4" />
                <span className="font-mono">{masterDeck.length}</span>
              </button>

              <button
                onClick={startNewRun}
                className="brutal-btn flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-zinc-800 text-xs"
                title="Restart Run"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">NEW RUN</span>
              </button>
            </>
          )}

          <button
            onClick={toggleMute}
            className="brutal-btn p-2 bg-white dark:bg-zinc-800"
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleDarkMode}
            className="brutal-btn flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-900 text-white dark:bg-amber-300 dark:text-black text-xs"
            title="Toggle Light / Dark Mode"
            aria-label="Toggle Light / Dark Mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span className="hidden sm:inline font-mono">{darkMode ? 'LIGHT' : 'DARK'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
