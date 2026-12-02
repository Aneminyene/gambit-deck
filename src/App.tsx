import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore';
import { TopBar } from './components/TopBar';
import { TitleScreen } from './components/TitleScreen';
import { BattleView } from './components/BattleView';
import { ShopView } from './components/ShopView';
import { ResultModal } from './components/ResultModal';
import { DeckModal } from './components/DeckModal';

export function App() {
  const { darkMode, screen } = useGameStore();
  const [deckOpen, setDeckOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className="min-h-screen cardstock-bg flex flex-col">
      <TopBar onOpenDeck={() => setDeckOpen(true)} />

      <main className="flex-1">
        {screen === 'TITLE' && <TitleScreen />}
        {screen === 'BATTLE' && <BattleView />}
        {screen === 'SHOP' && <ShopView />}
        {(screen === 'VICTORY' || screen === 'DEFEAT') && <ResultModal />}
      </main>

      <DeckModal open={deckOpen} onClose={() => setDeckOpen(false)} />
    </div>
  );
}

export default App;
