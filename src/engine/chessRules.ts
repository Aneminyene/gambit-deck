import { Chess, Move, PieceSymbol, Square } from 'chess.js';
import { Boulder, CardId, EncounterDef, PersistentArmy } from '../types/game';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function squareToCoords(sq: string): { file: number; rank: number } {
  const file = FILES.indexOf(sq[0] as (typeof FILES)[number]);
  const rank = parseInt(sq[1], 10) - 1;
  return { file, rank };
}

export function coordsToSquare(file: number, rank: number): string | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}`;
}

export function chebyshevDistance(a: string, b: string): number {
  const ca = squareToCoords(a);
  const cb = squareToCoords(b);
  return Math.max(Math.abs(ca.file - cb.file), Math.abs(ca.rank - cb.rank));
}

export function getSquaresBetween(from: string, to: string): string[] {
  const a = squareToCoords(from);
  const b = squareToCoords(to);
  const df = b.file - a.file;
  const dr = b.rank - a.rank;

  const isStraight = df === 0 || dr === 0;
  const isDiagonal = Math.abs(df) === Math.abs(dr);
  if (!isStraight && !isDiagonal) return [];

  const stepF = df === 0 ? 0 : df > 0 ? 1 : -1;
  const stepR = dr === 0 ? 0 : dr > 0 ? 1 : -1;
  const steps = Math.max(Math.abs(df), Math.abs(dr));

  const squares: string[] = [];
  for (let i = 1; i < steps; i++) {
    const sq = coordsToSquare(a.file + stepF * i, a.rank + stepR * i);
    if (sq) squares.push(sq);
  }
  return squares;
}

export function buildInitialFen(army: PersistentArmy, encounter: EncounterDef): string {
  const chess = new Chess();
  chess.clear();

  // Place White King
  chess.put({ type: 'k', color: 'w' }, 'e1');

  // Place White back-rank pieces into preferred slots, then any remaining empty rank-1 slots
  const placeWhitePieces = (type: PieceSymbol, count: number, preferred: Square[]) => {
    let remaining = count;
    for (const sq of preferred) {
      if (remaining <= 0) break;
      if (!chess.get(sq)) {
        chess.put({ type, color: 'w' }, sq);
        remaining--;
      }
    }
    const fallback: Square[] = ['a1', 'b1', 'c1', 'd1', 'f1', 'g1', 'h1'];
    for (const sq of fallback) {
      if (remaining <= 0) break;
      if (!chess.get(sq)) {
        chess.put({ type, color: 'w' }, sq);
        remaining--;
      }
    }
  };

  placeWhitePieces('q', army.q, ['d1']);
  placeWhitePieces('r', army.r, ['a1', 'h1']);
  placeWhitePieces('b', army.b, ['c1', 'f1']);
  placeWhitePieces('n', army.n, ['b1', 'g1']);

  // Place White Pawns on rank 2 (and rank 3 if >8)
  const pawnSlots: Square[] = [
    'a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2',
    'a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'h3',
  ];
  for (let i = 0; i < Math.min(army.p, pawnSlots.length); i++) {
    chess.put({ type: 'p', color: 'w' }, pawnSlots[i]);
  }

  // Place Black pieces
  for (const bp of encounter.blackPieces) {
    chess.put({ type: bp.type, color: 'b' }, bp.square as Square);
  }

  // Ensure FEN turn is 'w', no castling, fullmove 1
  const parts = chess.fen().split(' ');
  parts[1] = 'w';
  parts[2] = '-';
  parts[3] = '-';
  parts[4] = '0';
  parts[5] = '1';
  return parts.join(' ');
}

export function setFenTurn(fen: string, turn: 'w' | 'b'): string {
  const parts = fen.split(' ');
  parts[1] = turn;
  parts[3] = '-';
  return parts.join(' ');
}

export interface RuleModifiers {
  boulders: Boulder[];
  frozenSquares: string[];
  shieldedSquares: string[];
  passiveId: EncounterDef['passiveId'];
}

export function getFilteredLegalMoves(fen: string, modifiers: RuleModifiers): Move[] {
  const chess = new Chess(fen);
  const turn = chess.turn();
  const rawMoves = chess.moves({ verbose: true });
  const boulderSet = new Set(modifiers.boulders.map((b) => b.square));
  const frozenSet = new Set(modifiers.frozenSquares);
  const shieldedSet = new Set(modifiers.shieldedSquares);

  return rawMoves.filter((m) => {
    // Cannot land on a boulder
    if (boulderSet.has(m.to)) return false;

    // Sliding pieces cannot pass through a boulder
    if (m.piece === 'r' || m.piece === 'b' || m.piece === 'q') {
      const between = getSquaresBetween(m.from, m.to);
      if (between.some((sq) => boulderSet.has(sq))) return false;
    }

    if (turn === 'b') {
      // Frozen enemy pieces cannot move or capture
      if (frozenSet.has(m.from)) return false;
      // Shielded friendly pieces cannot be captured
      if (m.captured && shieldedSet.has(m.to)) return false;
    }

    if (turn === 'w') {
      // Stage 2 Boss Passive: Shield Wall (Enemy Pawns cannot be captured by Pawns)
      if (modifiers.passiveId === 'shield_wall' && m.piece === 'p' && m.captured === 'p') {
        return false;
      }
    }

    return true;
  });
}

export function findKingSquare(fen: string, color: 'w' | 'b'): string | null {
  const chess = new Chess(fen);
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (cell && cell.type === 'k' && cell.color === color) {
        return cell.square;
      }
    }
  }
  return null;
}

export function countSurvivingWhiteArmy(fen: string): PersistentArmy {
  const chess = new Chess(fen);
  const board = chess.board();
  const army: PersistentArmy = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const cell = board[r][f];
      if (cell && cell.color === 'w' && cell.type !== 'k') {
        army[cell.type]++;
      }
    }
  }
  return army;
}

export function getValidCardTargets(
  cardId: CardId,
  fen: string,
  boulders: Boulder[],
  frozenSquares: string[],
  shieldedSquares: string[],
  step: 1 | 2 = 1,
  firstSquare?: string
): string[] {
  const chess = new Chess(fen);
  const board = chess.board();
  const boulderSet = new Set(boulders.map((b) => b.square));
  const frozenSet = new Set(frozenSquares);
  const shieldedSet = new Set(shieldedSquares);
  const targets: string[] = [];

  if (cardId === 'sidestep') {
    if (step === 1) {
      for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
          const cell = board[r][f];
          if (cell && cell.color === 'w' && cell.type === 'p') {
            const coords = squareToCoords(cell.square);
            const left = coordsToSquare(coords.file - 1, coords.rank);
            const right = coordsToSquare(coords.file + 1, coords.rank);
            const canLeft = left && !chess.get(left as Square) && !boulderSet.has(left);
            const canRight = right && !chess.get(right as Square) && !boulderSet.has(right);
            if (canLeft || canRight) targets.push(cell.square);
          }
        }
      }
    } else if (step === 2 && firstSquare) {
      const coords = squareToCoords(firstSquare);
      const left = coordsToSquare(coords.file - 1, coords.rank);
      const right = coordsToSquare(coords.file + 1, coords.rank);
      if (left && !chess.get(left as Square) && !boulderSet.has(left)) targets.push(left);
      if (right && !chess.get(right as Square) && !boulderSet.has(right)) targets.push(right);
    }
    return targets;
  }

  if (cardId === 'frost_nova') {
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.color === 'b' && cell.type !== 'k' && !frozenSet.has(cell.square)) {
          targets.push(cell.square);
        }
      }
    }
    return targets;
  }

  if (cardId === 'field_promotion') {
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.color === 'w' && cell.type === 'p') {
          targets.push(cell.square);
        }
      }
    }
    return targets;
  }

  if (cardId === 'aegis_shield') {
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.color === 'w' && cell.type !== 'k' && !shieldedSet.has(cell.square)) {
          targets.push(cell.square);
        }
      }
    }
    return targets;
  }

  if (cardId === 'tactical_swap') {
    const friendlyNonKings: string[] = [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.color === 'w' && cell.type !== 'k') {
          friendlyNonKings.push(cell.square);
        }
      }
    }
    if (friendlyNonKings.length < 2) return [];
    if (step === 1) return friendlyNonKings;
    return friendlyNonKings.filter((sq) => sq !== firstSquare);
  }

  if (cardId === 'reinforcements') {
    for (const rank of [0, 1]) {
      for (let f = 0; f < 8; f++) {
        const sq = coordsToSquare(f, rank)!;
        if (!chess.get(sq as Square) && !boulderSet.has(sq)) {
          targets.push(sq);
        }
      }
    }
    return targets;
  }

  if (cardId === 'snipe') {
    const kingSq = findKingSquare(fen, 'w');
    if (!kingSq) return [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.color === 'b' && cell.type === 'p') {
          if (chebyshevDistance(kingSq, cell.square) <= 2) {
            targets.push(cell.square);
          }
        }
      }
    }
    return targets;
  }

  if (cardId === 'stone_wall') {
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = coordsToSquare(f, r)!;
        if (!chess.get(sq as Square) && !boulderSet.has(sq)) {
          targets.push(sq);
        }
      }
    }
    return targets;
  }

  return [];
}
