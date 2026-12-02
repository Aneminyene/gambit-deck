import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Chess, Square } from 'chess.js';
import {
  Boulder,
  CardId,
  CardInstance,
  GameScreen,
  LogEntry,
  PersistentArmy,
  PieceType,
  TargetingState,
  TurnPhase,
} from '../types/game';
import { CARDS, DRAFT_POOL_IDS, STARTER_DECK_IDS } from '../data/cards';
import { ENCOUNTERS } from '../data/encounters';
import {
  buildInitialFen,
  coordsToSquare,
  countSurvivingWhiteArmy,
  getFilteredLegalMoves,
  getValidCardTargets,
  setFenTurn,
  squareToCoords,
} from '../engine/chessRules';
import { chooseAiMove } from '../engine/ai';
import { sound } from '../utils/sound';

let uidCounter = 1;
const uid = (prefix: string) => `${prefix}_${Date.now()}_${uidCounter++}`;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawFromPiles(
  drawPile: CardInstance[],
  discardPile: CardInstance[],
  count: number
): { drawn: CardInstance[]; nextDraw: CardInstance[]; nextDiscard: CardInstance[] } {
  let dPile = [...drawPile];
  let discPile = [...discardPile];
  const drawn: CardInstance[] = [];

  for (let i = 0; i < count; i++) {
    if (dPile.length === 0) {
      if (discPile.length === 0) break;
      dPile = shuffle(discPile);
      discPile = [];
    }
    const top = dPile.pop();
    if (top) drawn.push(top);
  }

  return { drawn, nextDraw: dPile, nextDiscard: discPile };
}

const INITIAL_ARMY: PersistentArmy = { p: 8, n: 0, b: 2, r: 2, q: 1 };

export interface GameState {
  // UI & Preferences
  darkMode: boolean;
  muted: boolean;
  screen: GameScreen;

  // Run state
  stage: 1 | 2 | 3;
  gold: number;
  masterDeck: CardId[];
  persistentArmy: PersistentArmy;
  shopOptions: CardId[];
  shopDrafted: boolean;

  // Battle state
  fen: string;
  turn: number;
  phase: TurnPhase;
  mana: number;
  maxMana: number;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  frozenSquares: string[];
  shieldedSquares: string[];
  boulders: Boulder[];
  extraMovePending: boolean;
  bloodlustActive: boolean;
  targeting: TargetingState | null;
  selectedPieceSquare: string | null;
  lastMove: { from: string; to: string } | null;
  logs: LogEntry[];
  battleResultMessage: string | null;

  // Actions
  toggleDarkMode: () => void;
  toggleMute: () => void;
  startNewRun: () => void;
  startStage: (stage: 1 | 2 | 3) => void;
  selectCard: (instanceId: string) => void;
  cancelTargeting: () => void;
  handleSquareClick: (square: string) => void;
  endCardPhase: () => void;
  makePlayerMove: (from: string, to: string, promotion?: PieceType) => boolean;
  runAiTurn: () => void;
  draftCard: (cardId: CardId) => void;
  revivePiece: (type: keyof PersistentArmy, cost: number) => void;
  proceedToNextStage: () => void;
  returnToTitle: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      darkMode: false,
      muted: false,
      screen: 'TITLE',

      stage: 1,
      gold: 0,
      masterDeck: [...STARTER_DECK_IDS],
      persistentArmy: { ...INITIAL_ARMY },
      shopOptions: [],
      shopDrafted: false,

      fen: '',
      turn: 1,
      phase: 'CARD_PHASE',
      mana: 3,
      maxMana: 3,
      drawPile: [],
      hand: [],
      discardPile: [],
      frozenSquares: [],
      shieldedSquares: [],
      boulders: [],
      extraMovePending: false,
      bloodlustActive: false,
      targeting: null,
      selectedPieceSquare: null,
      lastMove: null,
      logs: [],
      battleResultMessage: null,

      toggleDarkMode: () => set((s) => ({ darkMode: !s.darkMode })),
      toggleMute: () =>
        set((s) => {
          const next = !s.muted;
          sound.muted = next;
          return { muted: next };
        }),

      returnToTitle: () => set({ screen: 'TITLE' }),

      startNewRun: () => {
        set({
          stage: 1,
          gold: 0,
          masterDeck: [...STARTER_DECK_IDS],
          persistentArmy: { ...INITIAL_ARMY },
          shopOptions: [],
          shopDrafted: false,
        });
        get().startStage(1);
      },

      startStage: (stageNum) => {
        const encounter = ENCOUNTERS[stageNum - 1];
        const { persistentArmy, masterDeck } = get();
        const initialFen = buildInitialFen(persistentArmy, encounter);
        const deckInstances: CardInstance[] = shuffle(
          masterDeck.map((cardId) => ({ instanceId: uid('card'), cardId }))
        );
        const { drawn, nextDraw, nextDiscard } = drawFromPiles(deckInstances, [], 4);
        sound.playCardFlip();

        set({
          screen: 'BATTLE',
          stage: stageNum,
          fen: initialFen,
          turn: 1,
          phase: 'CARD_PHASE',
          mana: 3,
          maxMana: 3,
          drawPile: nextDraw,
          hand: drawn,
          discardPile: nextDiscard,
          frozenSquares: [],
          shieldedSquares: [],
          boulders: [],
          extraMovePending: false,
          bloodlustActive: false,
          targeting: null,
          selectedPieceSquare: null,
          lastMove: null,
          battleResultMessage: null,
          logs: [
            {
              id: uid('log'),
              turn: 1,
              actor: 'BOSS',
              text: `Encounter ${stageNum}: ${encounter.name} (${encounter.passiveName})`,
            },
          ],
        });
      },

      cancelTargeting: () => set({ targeting: null }),

      selectCard: (instanceId) => {
        const state = get();
        if (state.phase !== 'CARD_PHASE') return;

        // Clicking same card cancels targeting
        if (state.targeting?.cardInstanceId === instanceId) {
          set({ targeting: null });
          return;
        }

        const cardInst = state.hand.find((c) => c.instanceId === instanceId);
        if (!cardInst) return;
        const card = CARDS[cardInst.cardId];
        if (state.mana < card.cost) return;

        // Instant cast cards
        if (card.targetingMode === 'none') {
          if (card.id === 'time_warp') {
            if (state.extraMovePending) return;
            sound.playSpellCast();
            set((s) => ({
              mana: s.mana - card.cost,
              extraMovePending: true,
              hand: s.hand.filter((c) => c.instanceId !== instanceId),
              discardPile: [...s.discardPile, cardInst],
              targeting: null,
              logs: [
                ...s.logs,
                {
                  id: uid('log'),
                  turn: s.turn,
                  actor: 'CARD',
                  text: 'Cast Time Warp: +1 extra MOVE PHASE this turn.',
                },
              ],
            }));
            return;
          }

          if (card.id === 'bloodlust') {
            if (state.bloodlustActive) return;
            sound.playSpellCast();
            set((s) => ({
              mana: s.mana - card.cost,
              bloodlustActive: true,
              hand: s.hand.filter((c) => c.instanceId !== instanceId),
              discardPile: [...s.discardPile, cardInst],
              targeting: null,
              logs: [
                ...s.logs,
                {
                  id: uid('log'),
                  turn: s.turn,
                  actor: 'CARD',
                  text: 'Cast Bloodlust: Next capture refunds 2 Mana & draws 1 card.',
                },
              ],
            }));
            return;
          }
        }

        // Targeted cards
        const validSquares = getValidCardTargets(
          card.id,
          state.fen,
          state.boulders,
          state.frozenSquares,
          state.shieldedSquares,
          1
        );

        if (validSquares.length === 0) return;

        sound.playCardFlip();
        set({
          targeting: {
            cardInstanceId: instanceId,
            cardId: card.id,
            step: 1,
            validSquares,
          },
          selectedPieceSquare: null,
        });
      },

      handleSquareClick: (square) => {
        const state = get();

        // 1. Card targeting mode
        if (state.phase === 'CARD_PHASE' && state.targeting) {
          const { cardInstanceId, cardId, step, firstSquare, validSquares } = state.targeting;
          if (!validSquares.includes(square)) {
            set({ targeting: null });
            return;
          }

          const cardInst = state.hand.find((c) => c.instanceId === cardInstanceId);
          if (!cardInst) return;
          const card = CARDS[cardId];

          if (card.targetingMode === 'two_squares' && step === 1) {
            const step2Squares = getValidCardTargets(
              cardId,
              state.fen,
              state.boulders,
              state.frozenSquares,
              state.shieldedSquares,
              2,
              square
            );
            set({
              targeting: {
                cardInstanceId,
                cardId,
                step: 2,
                firstSquare: square,
                validSquares: step2Squares,
              },
            });
            return;
          }

          // Execute targeted card effect
          const chess = new Chess(state.fen);
          let logText = `Played ${card.name} on ${square.toUpperCase()}.`;

          if (cardId === 'sidestep' && firstSquare) {
            const piece = chess.remove(firstSquare as Square);
            if (piece) {
              chess.put({ type: 'p', color: 'w' }, square as Square);
              sound.playPieceMove();
              logText = `Sidestep: Pawn ${firstSquare.toUpperCase()} -> ${square.toUpperCase()}.`;
            }
          } else if (cardId === 'tactical_swap' && firstSquare) {
            const p1 = chess.remove(firstSquare as Square);
            const p2 = chess.remove(square as Square);
            if (p1 && p2) {
              chess.put(p1, square as Square);
              chess.put(p2, firstSquare as Square);
              sound.playSpellCast();
              logText = `Tactical Swap: ${firstSquare.toUpperCase()} <-> ${square.toUpperCase()}.`;
            }
          } else if (cardId === 'frost_nova') {
            sound.playFreeze();
            set((s) => ({
              mana: s.mana - card.cost,
              frozenSquares: [...s.frozenSquares, square],
              hand: s.hand.filter((c) => c.instanceId !== cardInstanceId),
              discardPile: [...s.discardPile, cardInst],
              targeting: null,
              logs: [
                ...s.logs,
                { id: uid('log'), turn: s.turn, actor: 'CARD', text: `Frost Nova froze ${square.toUpperCase()}!` },
              ],
            }));
            return;
          } else if (cardId === 'aegis_shield') {
            sound.playShield();
            set((s) => ({
              mana: s.mana - card.cost,
              shieldedSquares: [...s.shieldedSquares, square],
              hand: s.hand.filter((c) => c.instanceId !== cardInstanceId),
              discardPile: [...s.discardPile, cardInst],
              targeting: null,
              logs: [
                ...s.logs,
                { id: uid('log'), turn: s.turn, actor: 'CARD', text: `Aegis Shield protected ${square.toUpperCase()}!` },
              ],
            }));
            return;
          } else if (cardId === 'field_promotion') {
            chess.remove(square as Square);
            chess.put({ type: 'n', color: 'w' }, square as Square);
            sound.playSpellCast();
            logText = `Field Promotion: Pawn on ${square.toUpperCase()} promoted to Knight!`;
          } else if (cardId === 'reinforcements') {
            chess.put({ type: 'p', color: 'w' }, square as Square);
            sound.playSpellCast();
            logText = `Reinforcements: Spawned Pawn on ${square.toUpperCase()}.`;
          } else if (cardId === 'snipe') {
            chess.remove(square as Square);
            sound.playCapture();
            logText = `Snipe: Destroyed enemy Pawn on ${square.toUpperCase()}!`;
          } else if (cardId === 'stone_wall') {
            sound.playPieceMove();
            set((s) => ({
              mana: s.mana - card.cost,
              boulders: [...s.boulders, { square, turnsRemaining: 2 }],
              hand: s.hand.filter((c) => c.instanceId !== cardInstanceId),
              discardPile: [...s.discardPile, cardInst],
              targeting: null,
              logs: [
                ...s.logs,
                { id: uid('log'), turn: s.turn, actor: 'CARD', text: `Stone Wall placed Boulder on ${square.toUpperCase()}.` },
              ],
            }));
            return;
          }

          const nextFen = setFenTurn(chess.fen(), 'w');
          set((s) => ({
            fen: nextFen,
            mana: s.mana - card.cost,
            hand: s.hand.filter((c) => c.instanceId !== cardInstanceId),
            discardPile: [...s.discardPile, cardInst],
            targeting: null,
            logs: [...s.logs, { id: uid('log'), turn: s.turn, actor: 'CARD', text: logText }],
          }));
          return;
        }

        // 2. Click-to-move in MOVE_PHASE
        if (state.phase === 'MOVE_PHASE') {
          const encounter = ENCOUNTERS[state.stage - 1];
          const legalMoves = getFilteredLegalMoves(state.fen, {
            boulders: state.boulders,
            frozenSquares: state.frozenSquares,
            shieldedSquares: state.shieldedSquares,
            passiveId: encounter.passiveId,
          });

          if (state.selectedPieceSquare) {
            const matchingMove = legalMoves.find(
              (m) => m.from === state.selectedPieceSquare && m.to === square
            );
            if (matchingMove) {
              get().makePlayerMove(state.selectedPieceSquare, square, 'q');
              return;
            }
          }

          // Select a white piece with legal moves
          const hasMoves = legalMoves.some((m) => m.from === square);
          if (hasMoves) {
            set({ selectedPieceSquare: square });
          } else {
            set({ selectedPieceSquare: null });
          }
        }
      },

      endCardPhase: () => {
        const state = get();
        if (state.phase !== 'CARD_PHASE') return;
        const encounter = ENCOUNTERS[state.stage - 1];
        const legalMoves = getFilteredLegalMoves(state.fen, {
          boulders: state.boulders,
          frozenSquares: state.frozenSquares,
          shieldedSquares: state.shieldedSquares,
          passiveId: encounter.passiveId,
        });

        if (legalMoves.length === 0) {
          const chess = new Chess(state.fen);
          const msg = chess.inCheck()
            ? 'Checkmate! Your King has fallen.'
            : 'Stalemate! No legal moves remain.';
          sound.playDefeat();
          set({
            screen: 'DEFEAT',
            targeting: null,
            battleResultMessage: msg,
          });
          return;
        }

        set({
          phase: 'MOVE_PHASE',
          targeting: null,
          selectedPieceSquare: null,
        });
      },

      makePlayerMove: (from, to, promotion = 'q') => {
        const state = get();
        if (state.phase !== 'MOVE_PHASE') return false;

        const encounter = ENCOUNTERS[state.stage - 1];
        const modifiers = {
          boulders: state.boulders,
          frozenSquares: state.frozenSquares,
          shieldedSquares: state.shieldedSquares,
          passiveId: encounter.passiveId,
        };

        const legalMoves = getFilteredLegalMoves(state.fen, modifiers);
        const targetMove = legalMoves.find(
          (m) => m.from === from && m.to === to && (!m.promotion || m.promotion === promotion)
        );
        if (!targetMove) return false;

        const chess = new Chess(state.fen);
        const executed = chess.move(targetMove);
        if (!executed) return false;

        // Time Warp turn-1 checkmate restriction
        if (state.turn === 1 && state.extraMovePending && chess.isCheckmate()) {
          return false;
        }

        if (executed.captured) {
          sound.playCapture();
        } else {
          sound.playPieceMove();
        }

        // Bloodlust check
        let nextMana = state.mana;
        let nextHand = [...state.hand];
        let nextDraw = [...state.drawPile];
        let nextDiscard = [...state.discardPile];
        let nextBloodlust = state.bloodlustActive;
        const newLogs: LogEntry[] = [
          {
            id: uid('log'),
            turn: state.turn,
            actor: 'PLAYER',
            text: `Moved ${executed.san}`,
            fen: chess.fen(),
          },
        ];

        if (state.bloodlustActive && executed.captured) {
          nextMana += 2;
          const res = drawFromPiles(nextDraw, nextDiscard, 1);
          nextHand = [...nextHand, ...res.drawn];
          nextDraw = res.nextDraw;
          nextDiscard = res.nextDiscard;
          nextBloodlust = false;
          sound.playSpellCast();
          newLogs.push({
            id: uid('log'),
            turn: state.turn,
            actor: 'CARD',
            text: 'Bloodlust triggered: +2 Mana & drew 1 card!',
          });
        }

        // Check if Black is defeated (Checkmate or no Black King)
        const blackMovesAfter = getFilteredLegalMoves(chess.fen(), modifiers);
        if (chess.isCheckmate() || (chess.inCheck() && blackMovesAfter.length === 0)) {
          sound.playVictory();
          const surviving = countSurvivingWhiteArmy(chess.fen());
          const nextGold = state.gold + encounter.goldReward;

          if (state.stage === 3) {
            set((s) => ({
              fen: chess.fen(),
              gold: nextGold,
              persistentArmy: surviving,
              logs: [...s.logs, ...newLogs],
              screen: 'VICTORY',
              battleResultMessage: 'You defeated The Grand Inquisitor and conquered Act 1!',
            }));
          } else {
            const options = shuffle(DRAFT_POOL_IDS).slice(0, 3);
            set((s) => ({
              fen: chess.fen(),
              gold: nextGold,
              persistentArmy: surviving,
              shopOptions: options,
              shopDrafted: false,
              logs: [...s.logs, ...newLogs],
              screen: 'SHOP',
              battleResultMessage: `${encounter.name} defeated! Earned ${encounter.goldReward} Gold.`,
            }));
          }
          return true;
        }

        // Time Warp extra move
        if (state.extraMovePending) {
          const whiteTurnFen = setFenTurn(chess.fen(), 'w');
          set((s) => ({
            fen: whiteTurnFen,
            mana: nextMana,
            hand: nextHand,
            drawPile: nextDraw,
            discardPile: nextDiscard,
            bloodlustActive: nextBloodlust,
            extraMovePending: false,
            selectedPieceSquare: null,
            lastMove: { from, to },
            phase: 'MOVE_PHASE',
            logs: [
              ...s.logs,
              ...newLogs,
              {
                id: uid('log'),
                turn: s.turn,
                actor: 'CARD',
                text: 'Time Warp: Take your second MOVE PHASE!',
              },
            ],
          }));
          return true;
        }

        // Proceed to AI_TURN
        set((s) => ({
          fen: chess.fen(),
          mana: nextMana,
          hand: nextHand,
          drawPile: nextDraw,
          discardPile: nextDiscard,
          bloodlustActive: nextBloodlust,
          selectedPieceSquare: null,
          lastMove: { from, to },
          phase: 'AI_TURN',
          logs: [...s.logs, ...newLogs],
        }));

        setTimeout(() => {
          get().runAiTurn();
        }, 420);

        return true;
      },

      runAiTurn: () => {
        const state = get();
        if (state.phase !== 'AI_TURN' || state.screen !== 'BATTLE') return;

        const encounter = ENCOUNTERS[state.stage - 1];
        const modifiers = {
          boulders: state.boulders,
          frozenSquares: state.frozenSquares,
          shieldedSquares: state.shieldedSquares,
          passiveId: encounter.passiveId,
        };

        const aiMove = chooseAiMove(state.fen, encounter.aiDepth, modifiers);
        const chess = new Chess(state.fen);
        const turnLogs: LogEntry[] = [];
        let nextLastMove = state.lastMove;

        if (aiMove) {
          const executed = chess.move(aiMove);
          if (executed) {
            nextLastMove = { from: executed.from, to: executed.to };
            if (executed.captured) {
              sound.playCapture();
            } else {
              sound.playPieceMove();
            }
            turnLogs.push({
              id: uid('log'),
              turn: state.turn,
              actor: 'AI',
              text: `${encounter.name} played ${executed.san}`,
              fen: chess.fen(),
            });
          }
        } else {
          // AI has no legal moves (e.g. all pieces frozen or stalemated)
          turnLogs.push({
            id: uid('log'),
            turn: state.turn,
            actor: 'AI',
            text: `${encounter.name} could not move (frozen or blocked).`,
          });
        }

        // Boss Passive: Zealot's Fury (every 3 turns promote random enemy Pawn to Bishop)
        if (encounter.passiveId === 'zealots_fury' && state.turn % 3 === 0) {
          const board = chess.board();
          const blackPawns: string[] = [];
          for (let r = 0; r < 8; r++) {
            for (let f = 0; f < 8; f++) {
              const cell = board[r][f];
              if (cell && cell.color === 'b' && cell.type === 'p') {
                blackPawns.push(cell.square);
              }
            }
          }
          if (blackPawns.length > 0) {
            const chosenSq = blackPawns[Math.floor(Math.random() * blackPawns.length)];
            chess.remove(chosenSq as Square);
            chess.put({ type: 'b', color: 'b' }, chosenSq as Square);
            sound.playSpellCast();
            turnLogs.push({
              id: uid('log'),
              turn: state.turn,
              actor: 'BOSS',
              text: `Zealot's Fury! Enemy Pawn on ${chosenSq.toUpperCase()} promoted to Bishop!`,
            });
          }
        }

        // Ensure turn is back to White
        const nextFen = setFenTurn(chess.fen(), 'w');

        // Decrement boulders & clear 1-turn statuses
        const nextBoulders = state.boulders
          .map((b) => ({ ...b, turnsRemaining: b.turnsRemaining - 1 }))
          .filter((b) => b.turnsRemaining > 0);

        // Draw up to 4 cards for next turn
        const needed = Math.max(0, 4 - state.hand.length);
        const { drawn, nextDraw, nextDiscard } = drawFromPiles(
          state.drawPile,
          state.discardPile,
          needed
        );
        if (drawn.length > 0) sound.playCardFlip();

        const nextTurn = state.turn + 1;

        set((s) => ({
          fen: nextFen,
          turn: nextTurn,
          phase: 'CARD_PHASE',
          mana: s.maxMana,
          hand: [...s.hand, ...drawn],
          drawPile: nextDraw,
          discardPile: nextDiscard,
          frozenSquares: [],
          shieldedSquares: [],
          boulders: nextBoulders,
          bloodlustActive: false,
          extraMovePending: false,
          lastMove: nextLastMove,
          logs: [...s.logs, ...turnLogs],
        }));

        // Check if White is checkmated AND has no cards playable?
        // Actually, let player use CARD_PHASE to try saving their King if they have cards!
      },

      draftCard: (cardId) => {
        const state = get();
        if (state.shopDrafted) return;
        sound.playCardFlip();
        set({
          masterDeck: [...state.masterDeck, cardId],
          shopDrafted: true,
        });
      },

      revivePiece: (type, cost) => {
        const state = get();
        const maxMap: Record<keyof PersistentArmy, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
        if (state.gold < cost) return;
        if (state.persistentArmy[type] >= maxMap[type]) return;
        sound.playShield();
        set({
          gold: state.gold - cost,
          persistentArmy: {
            ...state.persistentArmy,
            [type]: state.persistentArmy[type] + 1,
          },
        });
      },

      proceedToNextStage: () => {
        const nextStage = (get().stage + 1) as 1 | 2 | 3;
        get().startStage(nextStage);
      },
    }),
    {
      name: 'gambit-deck-storage-v1',
      partialize: (state) => ({
        darkMode: state.darkMode,
        muted: state.muted,
        screen: state.screen,
        stage: state.stage,
        gold: state.gold,
        masterDeck: state.masterDeck,
        persistentArmy: state.persistentArmy,
        shopOptions: state.shopOptions,
        shopDrafted: state.shopDrafted,
        fen: state.fen,
        turn: state.turn,
        phase: state.phase,
        mana: state.mana,
        maxMana: state.maxMana,
        drawPile: state.drawPile,
        hand: state.hand,
        discardPile: state.discardPile,
        frozenSquares: state.frozenSquares,
        shieldedSquares: state.shieldedSquares,
        boulders: state.boulders,
        extraMovePending: state.extraMovePending,
        bloodlustActive: state.bloodlustActive,
        logs: state.logs,
      }),
    }
  )
);

// Helper for coordinate debugging if needed
export { squareToCoords, coordsToSquare };
