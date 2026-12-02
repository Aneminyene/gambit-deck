import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Clock,
  Crosshair,
  Flame,
  Mountain,
  MoveHorizontal,
  Shield,
  Snowflake,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { CardDef, CardId, Rarity } from '../types/game';

const RARITY_STYLES: Record<Rarity, { bar: string; badge: string; label: string }> = {
  common: {
    bar: 'bg-rarity-common',
    badge: 'bg-rarity-common text-white',
    label: 'COMMON',
  },
  rare: {
    bar: 'bg-rarity-rare',
    badge: 'bg-rarity-rare text-white',
    label: 'RARE',
  },
  legendary: {
    bar: 'bg-rarity-legendary',
    badge: 'bg-rarity-legendary text-black',
    label: 'LEGENDARY',
  },
  boss: {
    bar: 'bg-rarity-boss',
    badge: 'bg-rarity-boss text-white',
    label: 'BOSS',
  },
};

function CardIcon({ id }: { id: CardId }) {
  const cls = 'w-6 h-6';
  switch (id) {
    case 'sidestep':
      return <MoveHorizontal className={cls} />;
    case 'frost_nova':
      return <Snowflake className={cls} />;
    case 'field_promotion':
      return <Sparkles className={cls} />;
    case 'aegis_shield':
      return <Shield className={cls} />;
    case 'tactical_swap':
      return <ArrowLeftRight className={cls} />;
    case 'reinforcements':
      return <UserPlus className={cls} />;
    case 'snipe':
      return <Crosshair className={cls} />;
    case 'time_warp':
      return <Clock className={cls} />;
    case 'stone_wall':
      return <Mountain className={cls} />;
    case 'bloodlust':
      return <Flame className={cls} />;
  }
}

interface CardItemProps {
  card: CardDef;
  playable?: boolean;
  selected?: boolean;
  disabledReason?: string;
  onClick?: () => void;
  compact?: boolean;
}

export const CardItem: React.FC<CardItemProps> = ({
  card,
  playable = true,
  selected = false,
  disabledReason,
  onClick,
  compact = false,
}) => {
  const rarityStyle = RARITY_STYLES[card.rarity];

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={!playable && !onClick}
      whileHover={playable ? { y: -8, scale: 1.02 } : undefined}
      whileTap={playable ? { y: 1, scale: 0.98 } : undefined}
      className={`relative flex flex-col justify-between text-left border-2 border-black bg-white dark:bg-zinc-900 transition-shadow select-none ${
        compact ? 'w-44 min-h-[210px]' : 'w-44 sm:w-48 min-h-[232px]'
      } ${
        selected
          ? 'ring-4 ring-amber-400 shadow-[6px_6px_0px_#000] -translate-y-2'
          : 'shadow-brutal'
      } ${!playable ? 'opacity-55 grayscale-[35%] cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {/* Top Rarity Strip */}
      <div className={`h-2 w-full border-b-2 border-black ${rarityStyle.bar}`} />

      {/* Header: Cost + Type */}
      <div className="flex items-center justify-between px-3 pt-2.5">
        <div
          className="w-8 h-8 flex items-center justify-center border-2 border-black bg-amber-300 text-black font-mono font-extrabold text-base shadow-[2px_2px_0px_#000]"
          title={`${card.cost} Mana`}
        >
          {card.cost}
        </div>
        <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 border border-black bg-parchment dark:bg-zinc-800 dark:text-zinc-200">
          {card.type}
        </span>
      </div>

      {/* Icon & Title */}
      <div className="px-3 py-2 flex flex-col items-center text-center gap-1.5">
        <div className="p-2 border-2 border-black bg-parchment dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
          <CardIcon id={card.id} />
        </div>
        <h3 className="font-bold text-sm sm:text-base leading-tight tracking-tight text-zinc-950 dark:text-white">
          {card.name}
        </h3>
      </div>

      {/* Description */}
      <div className="px-3 pb-2.5 flex-1 flex items-center">
        <p className="text-xs leading-snug text-zinc-700 dark:text-zinc-300 font-medium text-center w-full">
          {card.description}
        </p>
      </div>

      {/* Footer Rarity */}
      <div
        className={`px-2 py-1 border-t-2 border-black font-mono text-[10px] font-bold tracking-wider flex items-center justify-between ${rarityStyle.badge}`}
      >
        <span>{rarityStyle.label}</span>
        {disabledReason && <span className="text-[9px] uppercase">{disabledReason}</span>}
      </div>
    </motion.button>
  );
};
