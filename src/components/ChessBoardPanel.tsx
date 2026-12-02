import React, { useMemo } from 'react';
import { Chessboard } from 'react-chessboard';
import { Mountain, Shield, Snowflake } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { ENCOUNTERS } from '../data/encounters';
import { getFilteredLegalMoves } from '../engine/chessRules';

export const ChessBoardPanel: React.FC = () => {
  const {
    fen,
    stage,
    phase,
    targeting,
    selectedPieceSquare,
    lastMove,
    frozenSquares,
    shieldedSquares,
    boulders,
    handleSquareClick,
    makePlayerMove,
  } = useGameStore();

  const encounter = ENCOUNTERS[stage - 1];

  const legalMoveTargets = useMemo(() => {
    if (phase !== 'MOVE_PHASE' || !selectedPieceSquare) return new Set<string>();
    const moves = getFilteredLegalMoves(fen, {
      boulders,
      frozenSquares,
      shieldedSquares,
      passiveId: encounter.passiveId,
    });
    return new Set(moves.filter((m) => m.from === selectedPieceSquare).map((m) => m.to));
  }, [fen, phase, selectedPieceSquare, boulders, frozenSquares, shieldedSquares, encounter.passiveId]);

  const validTargetSet = useMemo(
    () => new Set(targeting?.validSquares ?? []),
    [targeting]
  );

  const boulderMap = useMemo(() => {
    const map = new Map<string, number>();
    boulders.forEach((b) => map.set(b.square, b.turnsRemaining));
    return map;
  }, [boulders]);

  const frozenSet = useMemo(() => new Set(frozenSquares), [frozenSquares]);
  const shieldedSet = useMemo(() => new Set(shieldedSquares), [shieldedSquares]);

  const customSquareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: 'rgba(245, 158, 11, 0.35)' };
      styles[lastMove.to] = { backgroundColor: 'rgba(245, 158, 11, 0.45)' };
    }

    if (selectedPieceSquare) {
      styles[selectedPieceSquare] = {
        boxShadow: 'inset 0 0 0 4px #000000',
        backgroundColor: 'rgba(37, 99, 235, 0.35)',
      };
    }

    if (targeting?.firstSquare) {
      styles[targeting.firstSquare] = {
        boxShadow: 'inset 0 0 0 4px #D97706',
        backgroundColor: 'rgba(217, 119, 6, 0.45)',
      };
    }

    validTargetSet.forEach((sq) => {
      styles[sq] = {
        boxShadow: 'inset 0 0 0 3px #2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.32)',
        cursor: 'pointer',
      };
    });

    return styles;
  }, [lastMove, selectedPieceSquare, targeting, validTargetSet]);

  const CustomSquare = useMemo(() => {
    const Renderer: NonNullable<React.ComponentProps<typeof Chessboard>['customSquare']> = ({
      square,
      style,
      children,
    }) => {
      const isFrozen = frozenSet.has(square);
      const isShielded = shieldedSet.has(square);
      const boulderTurns = boulderMap.get(square);
      const isMoveDest = legalMoveTargets.has(square);
      const isCardTarget = validTargetSet.has(square);

      return (
        <div style={style} className="relative w-full h-full">
          {children}

          {/* Legal chess move indicator */}
          {isMoveDest && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
              <div className="w-4 h-4 rounded-full bg-black/50 border-2 border-white" />
            </div>
          )}

          {/* Card target crosshair pulse */}
          {isCardTarget && (
            <div className="pointer-events-none absolute top-1 left-1 z-20">
              <div className="w-2.5 h-2.5 bg-rarity-rare border border-black animate-pulse" />
            </div>
          )}

          {/* Frozen status */}
          {isFrozen && (
            <div
              className="pointer-events-none absolute inset-0 bg-cyan-400/35 border-2 border-cyan-600 z-20 flex items-start justify-end p-0.5"
              title="Frozen: Cannot move or capture next turn"
            >
              <div className="bg-cyan-300 border border-black p-0.5 shadow-sm">
                <Snowflake className="w-3 h-3 text-black" />
              </div>
            </div>
          )}

          {/* Shielded status */}
          {isShielded && (
            <div
              className="pointer-events-none absolute inset-0 bg-amber-300/25 border-2 border-amber-600 z-20 flex items-start justify-end p-0.5"
              title="Aegis Shield: Cannot be captured next turn"
            >
              <div className="bg-amber-300 border border-black p-0.5 shadow-sm">
                <Shield className="w-3 h-3 text-black" />
              </div>
            </div>
          )}

          {/* Boulder obstacle */}
          {boulderTurns !== undefined && (
            <div
              className="pointer-events-none absolute inset-1 bg-zinc-700 border-2 border-black shadow-[2px_2px_0px_#000] z-20 flex flex-col items-center justify-center text-white"
              title={`Boulder (${boulderTurns} turns remaining)`}
            >
              <Mountain className="w-5 h-5 text-zinc-200" />
              <span className="font-mono text-[10px] font-bold leading-none mt-0.5">
                {boulderTurns}T
              </span>
            </div>
          )}
        </div>
      );
    };
    return Renderer;
  }, [frozenSet, shieldedSet, boulderMap, legalMoveTargets, validTargetSet]);

  return (
    <div className="w-full max-w-[520px] mx-auto">
      <Chessboard
        id="gambit-deck-board"
        position={fen}
        onPieceDrop={(source, target) => makePlayerMove(source, target, 'q')}
        onSquareClick={(sq) => handleSquareClick(sq)}
        arePiecesDraggable={phase === 'MOVE_PHASE' && !targeting}
        customLightSquareStyle={{ backgroundColor: '#EEEED2' }}
        customDarkSquareStyle={{ backgroundColor: '#769656' }}
        customBoardStyle={{
          border: '3px solid #000000',
          boxShadow: '6px 6px 0px #000000',
        }}
        customSquareStyles={customSquareStyles}
        customSquare={CustomSquare}
        animationDuration={180}
      />
    </div>
  );
};
