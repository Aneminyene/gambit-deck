# Gambit Deck

A client-side **Roguelike Deckbuilder × Tactical Chess** game built with React, TypeScript, Tailwind CSS, `chess.js`, and Zustand, styled in **Tactile Neo-Brutalism** with a persisted Light/Dark mode toggle.

## Core Gameplay Loop

1. **Starter Setup:** Begin a run with a standard White army **minus 2 Knights** (`K`, `Q`, `2R`, `2B`, `8P`) and an **8-card starter deck** (2× Sidestep, 2× Frost Nova, 2× Aegis Shield, 1× Reinforcements, 1× Stone Wall).
2. **2-Phase Player Turns + AI Turn:**
   - **Card Phase:** Draw up to 4 cards and gain **3 Mana**. Cast tactical spells, buffs, or summons to mutate the board (`chess.js` FEN) or apply square modifiers.
   - **Move Phase:** Execute 1 legal chess move. If your King is in Check, you must resolve Check using cards or your move.
   - **AI Turn:** The opponent AI evaluates the mutated board (respecting frozen pieces, Aegis shields, boulders, and boss passives) and responds.
3. **Post-Match Draft & Armory:** Defeat an encounter to earn **Gold**, draft **1 of 3** new cards into your persistent deck, and spend Gold to revive fallen pieces or recruit Knights.
4. **3-Stage Gauntlet:**
   - **Stage 1 — The Militia (Easy):** King, 1 Rook, 1 Knight, 5 Pawns. No modifier.
   - **Stage 2 — The Iron Phalanx (Medium):** King, 2 Bishops, 1 Rook, 6 Pawns. **Passive — Shield Wall:** Enemy Pawns cannot be captured by your Pawns.
   - **Stage 3 — The Grand Inquisitor (Boss):** Full standard army minus 1 Rook. **Passive — Zealot's Fury:** Every 3 turns, a random enemy Pawn is promoted into a Bishop.

## Card Pool (10 Cards)

| Card | Cost | Type | Rarity | Effect |
| :--- | :--- | :--- | :--- | :--- |
| **Sidestep** | 1 | Spell | Common | Move any friendly Pawn 1 square horizontally to an empty tile. |
| **Frost Nova** | 1 | Spell | Common | Freeze an enemy piece. It cannot move or capture on the AI's next turn. |
| **Aegis Shield** | 1 | Buff | Common | Target friendly piece cannot be captured during the AI's next turn. |
| **Reinforcements** | 2 | Summon | Common | Spawn a friendly Pawn on any empty square on your 1st or 2nd rank. |
| **Stone Wall** | 1 | Summon | Common | Place a neutral, uncapturable Boulder on an empty square for 2 turns. |
| **Field Promotion** | 2 | Spell | Rare | Permanently upgrade a friendly Pawn on the board into a Knight. |
| **Tactical Swap** | 2 | Spell | Rare | Swap the positions of any two friendly non-King pieces. |
| **Snipe** | 3 | Spell | Rare | Destroy an enemy Pawn within 2 squares of your King without moving. |
| **Bloodlust** | 2 | Buff | Rare | If your next move captures an enemy piece, refund 2 Mana and draw 1 card. |
| **Time Warp** | 3 | Spell | Legendary | After your Move Phase, take a second consecutive Move Phase (cannot checkmate on turn 1). |

## Tech Stack

- **UI & Styling:** React 18, TypeScript, Tailwind CSS, Framer Motion, Lucide React
- **Chess & AI:** `chess.js`, `react-chessboard`, custom rule-aware Alpha-Beta minimax AI (`src/engine/ai.ts`)
- **State & Persistence:** Zustand with `persist` (`localStorage`)
- **Audio:** Web Audio API procedural sound effects (`src/utils/sound.ts`)
- **Testing:** Vitest

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check with `tsc -b` and build for production
- `npm run test` — Run unit tests with Vitest
