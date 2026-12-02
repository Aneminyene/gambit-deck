import React from 'react';
import { X } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { CARDS } from '../data/cards';
import { CardItem } from './CardItem';

interface DeckModalProps {
  open: boolean;
  onClose: () => void;
}

export const DeckModal: React.FC<DeckModalProps> = ({ open, onClose }) => {
  const { masterDeck } = useGameStore();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="brutal-panel w-full max-w-4xl max-h-[85vh] flex flex-col bg-parchment dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b-2 border-black bg-white dark:bg-zinc-950">
          <div>
            <h2 className="font-bold text-lg uppercase">Master Deck ({masterDeck.length} Cards)</h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              All cards currently in your run deck.
            </p>
          </div>
          <button
            onClick={onClose}
            className="brutal-btn p-1.5 bg-white dark:bg-zinc-800"
            aria-label="Close Deck Viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-wrap justify-center gap-4">
          {masterDeck.map((cardId, idx) => (
            <CardItem key={`${cardId}-${idx}`} card={CARDS[cardId]} compact />
          ))}
        </div>
      </div>
    </div>
  );
};
