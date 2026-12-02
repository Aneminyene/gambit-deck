export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export type Rarity = 'common' | 'rare' | 'legendary' | 'boss';
export type CardType = 'Spell' | 'Buff' | 'Summon';

export type CardId =
  | 'sidestep'
  | 'frost_nova'
  | 'field_promotion'
  | 'aegis_shield'
  | 'tactical_swap'
  | 'reinforcements'
  | 'snipe'
  | 'time_warp'
  | 'stone_wall'
  | 'bloodlust';

export type TargetingMode = 'none' | 'single_square' | 'two_squares';

export interface CardDef {
  id: CardId;
  name: string;
  cost: number;
  type: CardType;
  rarity: Rarity;
  description: string;
  targetingMode: TargetingMode;
  targetHint: string;
}

export interface CardInstance {
  instanceId: string;
  cardId: CardId;
}

export type TurnPhase = 'CARD_PHASE' | 'MOVE_PHASE' | 'AI_TURN';
export type GameScreen = 'TITLE' | 'BATTLE' | 'SHOP' | 'VICTORY' | 'DEFEAT';

export interface Boulder {
  square: string;
  turnsRemaining: number;
}

export interface EncounterDef {
  stage: 1 | 2 | 3;
  name: string;
  subtitle: string;
  difficulty: 'Easy' | 'Medium' | 'Boss';
  passiveId: 'none' | 'shield_wall' | 'zealots_fury';
  passiveName: string;
  passiveDescription: string;
  aiDepth: number;
  goldReward: number;
  blackPieces: Array<{ square: string; type: PieceType }>;
}

export interface PersistentArmy {
  p: number;
  n: number;
  b: number;
  r: number;
  q: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  actor: 'PLAYER' | 'AI' | 'CARD' | 'BOSS';
  text: string;
  fen?: string;
}

export interface TargetingState {
  cardInstanceId: string;
  cardId: CardId;
  step: 1 | 2;
  firstSquare?: string;
  validSquares: string[];
}
