# Browser Chess

A two-player chess game for an Analysis of Algorithms semester project. You play White against a JavaScript engine that uses minimax with alpha-beta pruning.

## How to play

Keep `index.html` and `engine.js` in the same folder and open `index.html` in your browser. Click a piece, then a highlighted square to move. The game works offline.

## How it works

- `index.html` draws the board and handles clicks.
- `engine.js` generates legal moves and searches three individual turns ahead. It scores positions using piece values and a small center bonus for pawns and knights. Alpha-beta pruning skips branches once they cannot improve the choice.

The game supports castling, en passant, checkmate, and stalemate. Pawns automatically promote to queens. Stalemate is the only draw condition the engine detects.
