import { Chess, Move } from 'chess.js';
import { getFilteredLegalMoves, RuleModifiers } from './chessRules';

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Center control bonus
function centerBonus(square: string): number {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = parseInt(square[1], 10) - 1;
  const distFromCenter = Math.abs(3.5 - file) + Math.abs(3.5 - rank);
  return Math.round((7 - distFromCenter) * 6);
}

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'b' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return 0;
  }

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const val = PIECE_VALUES[piece.type] + (piece.type !== 'k' ? centerBonus(piece.square) : 0);
      score += piece.color === 'b' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreA = (a.captured ? PIECE_VALUES[a.captured] * 10 : 0) + (a.promotion ? 800 : 0);
    const scoreB = (b.captured ? PIECE_VALUES[b.captured] * 10 : 0) + (b.promotion ? 800 : 0);
    return scoreB - scoreA;
  });
}

function minimax(
  fen: string,
  depth: number,
  alpha: number,
  beta: number,
  maximizingBlack: boolean,
  modifiers: RuleModifiers
): number {
  const chess = new Chess(fen);
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = orderMoves(getFilteredLegalMoves(fen, modifiers));
  if (moves.length === 0) {
    if (chess.inCheck()) {
      return maximizingBlack ? -99999 : 99999;
    }
    return 0; // stalemate
  }

  if (maximizingBlack) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const next = new Chess(fen);
      next.move(move);
      const ev = minimax(next.fen(), depth - 1, alpha, beta, false, modifiers);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const next = new Chess(fen);
      next.move(move);
      const ev = minimax(next.fen(), depth - 1, alpha, beta, true, modifiers);
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function chooseAiMove(
  fen: string,
  depth: number,
  modifiers: RuleModifiers
): Move | null {
  const legalMoves = orderMoves(getFilteredLegalMoves(fen, modifiers));
  if (legalMoves.length === 0) return null;

  let bestMove = legalMoves[0];
  let bestScore = -Infinity;

  for (const move of legalMoves) {
    const next = new Chess(fen);
    next.move(move);
    const score = minimax(next.fen(), Math.max(0, depth - 1), -Infinity, Infinity, false, modifiers);
    // Slight jitter on equal moves so AI feels varied
    const jitter = Math.random() * 4;
    if (score + jitter > bestScore) {
      bestScore = score + jitter;
      bestMove = move;
    }
  }

  return bestMove;
}
