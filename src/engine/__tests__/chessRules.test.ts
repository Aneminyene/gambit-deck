import { describe, expect, it } from 'vitest';
import {
  buildInitialFen,
  getFilteredLegalMoves,
  getValidCardTargets,
} from '../chessRules';
import { ENCOUNTERS } from '../../data/encounters';
import { chooseAiMove } from '../ai';

const STARTER_ARMY = { p: 8, n: 0, b: 2, r: 2, q: 1 };

describe('Gambit Deck Rules & Engine', () => {
  it('builds initial FEN without White Knights for Stage 1', () => {
    const fen = buildInitialFen(STARTER_ARMY, ENCOUNTERS[0]);
    expect(fen).toContain('R1BQKB1R');
    expect(fen).toContain('PPPPPPPP');
  });

  it('respects Boulder blocking for both landing and sliding', () => {
    const fen = buildInitialFen(STARTER_ARMY, ENCOUNTERS[0]);
    // Put a boulder on a3 — White Rook on a1 shouldn't be able to reach a3 or beyond even if a2 was empty
    const clearA2 = fen.replace('PPPPPPPP', '1PPPPPPP');
    const moves = getFilteredLegalMoves(clearA2, {
      boulders: [{ square: 'a3', turnsRemaining: 2 }],
      frozenSquares: [],
      shieldedSquares: [],
      passiveId: 'none',
    });
    const rookMoves = moves.filter((m) => m.from === 'a1').map((m) => m.to);
    expect(rookMoves).toContain('a2');
    expect(rookMoves).not.toContain('a3');
    expect(rookMoves).not.toContain('a4');
  });

  it('respects Shield Wall passive (White Pawns cannot capture Black Pawns)', () => {
    const fen = '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1';
    const normalMoves = getFilteredLegalMoves(fen, {
      boulders: [],
      frozenSquares: [],
      shieldedSquares: [],
      passiveId: 'none',
    });
    expect(normalMoves.some((m) => m.from === 'e4' && m.to === 'd5')).toBe(true);

    const shieldWallMoves = getFilteredLegalMoves(fen, {
      boulders: [],
      frozenSquares: [],
      shieldedSquares: [],
      passiveId: 'shield_wall',
    });
    expect(shieldWallMoves.some((m) => m.from === 'e4' && m.to === 'd5')).toBe(false);
  });

  it('prevents Frozen Black pieces from moving and protects Shielded White pieces', () => {
    const fen = '4k3/8/8/3r4/3Q4/8/8/4K3 b - - 0 1';
    const frozenMoves = getFilteredLegalMoves(fen, {
      boulders: [],
      frozenSquares: ['d5'],
      shieldedSquares: [],
      passiveId: 'none',
    });
    expect(frozenMoves.some((m) => m.from === 'd5')).toBe(false);

    const shieldedMoves = getFilteredLegalMoves(fen, {
      boulders: [],
      frozenSquares: [],
      shieldedSquares: ['d4'],
      passiveId: 'none',
    });
    expect(shieldedMoves.some((m) => m.to === 'd4')).toBe(false);
  });

  it('computes valid targets for Snipe (within 2 squares of White King) and Sidestep', () => {
    const fen = '4k3/8/8/8/8/3p4/4P3/4K3 w - - 0 1';
    const snipeTargets = getValidCardTargets('snipe', fen, [], [], []);
    expect(snipeTargets).toEqual(['d3']);

    const sidestepStep1 = getValidCardTargets('sidestep', fen, [], [], [], 1);
    expect(sidestepStep1).toEqual(['e2']);

    const sidestepStep2 = getValidCardTargets('sidestep', fen, [], [], [], 2, 'e2');
    expect(sidestepStep2.sort()).toEqual(['d2', 'f2']);
  });

  it('AI chooses a legal move', () => {
    const fen = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 1';
    const move = chooseAiMove(fen, 1, {
      boulders: [],
      frozenSquares: [],
      shieldedSquares: [],
      passiveId: 'none',
    });
    expect(move).not.toBeNull();
    expect(move?.from).toBe('e8');
  });
});
