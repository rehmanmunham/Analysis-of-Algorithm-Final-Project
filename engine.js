// Squares run from a8 (0) to h1 (63). White is positive, Black is negative.
const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
const straight = [-8, 8, -1, 1], diagonal = [-9, -7, 7, 9];
const rays = straight.concat(diagonal);
const jumps = [-17, -15, -10, -6, 6, 10, 15, 17];
const directions = [[], [], jumps, diagonal, straight, rays, rays];

function newGame() {
    const rank = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];
    const board = [...rank.map(p => -p), ...Array(8).fill(-PAWN),
        ...Array(32).fill(0), ...Array(8).fill(PAWN), ...rank];
    return { board, turn: 1, touched: Array(64).fill(false), ep: -1 };
}

// Keep steps and knight jumps from wrapping around a board edge.
function inside(from, to) {
    return to >= 0 && to < 64 && Math.abs(from % 8 - to % 8) <= 2;
}

function attacked(board, square, enemy) {
    for (const d of jumps)
        if (inside(square, square + d) && board[square + d] === enemy * KNIGHT) return true;
    for (const d of rays) {
        for (let i = square + d; inside(i - d, i); i += d) {
            const piece = board[i] * enemy;
            if (!piece) continue;
            if (piece === QUEEN || piece === (straight.includes(d) ? ROOK : BISHOP)) return true;
            if (i === square + d && (piece === KING ||
                (piece === PAWN && Math.abs(d - 8 * enemy) === 1))) return true;
            break;
        }
    }
    return false;
}

function inCheck({ board, turn }) {
    return attacked(board, board.indexOf(turn * KING), -turn);
}

// Try moves on copies so searching never changes the current game.
function play(game, { from, to }) {
    const board = game.board.slice(), turn = game.turn;
    const touched = game.touched.slice(); // Track castling rights.
    touched[from] = touched[to] = true;
    const piece = Math.abs(board[from]);
    let ep = -1; // En passant target for the next turn only.
    board[to] = board[from];
    board[from] = 0;
    if (piece === PAWN) {
        if (to === game.ep) board[to + 8 * turn] = 0;
        if (Math.abs(to - from) === 16) ep = (to + from) / 2;
        if (to < 8 || to >= 56) board[to] = turn * QUEEN;
    }
    if (piece === KING && Math.abs(to - from) === 2) {
        const rook = to > from ? from + 3 : from - 4;
        board[(from + to) / 2] = board[rook];
        board[rook] = 0;
    }
    return { board, turn: -turn, touched, ep };
}

function legalMoves(game) {
    const { board, turn, touched, ep } = game;
    const moves = [];
    for (let from = 0; from < 64; from++) {
        const piece = board[from] * turn;
        if (piece <= 0) continue;
        const add = to => moves.push({ from, to });
        if (piece === PAWN) {
            const front = from - 8 * turn;
            const start = Math.floor(from / 8) === (turn === 1 ? 6 : 1);
            if (!board[front]) {
                add(front);
                if (start && !board[front - 8 * turn]) add(front - 8 * turn);
            }
            for (const to of [front - 1, front + 1])
                if (inside(from, to) && (board[to] * turn < 0 || to === ep)) add(to);
        }
        for (const d of directions[piece]) {
            for (let to = from + d; inside(to - d, to); to += d) {
                if (board[to] * turn > 0) break;
                add(to);
                if (board[to] || piece === KING || piece === KNIGHT) break;
            }
        }
        if (piece === KING && !touched[from] && !inCheck(game)) {
            for (const d of [-1, 1]) {
                const rook = d === 1 ? from + 3 : from - 4;
                if (board[rook] !== turn * ROOK || touched[rook]) continue;
                if (board[from + d] || board[from + 2*d] || (d === -1 && board[from - 3])) continue;
                if (!attacked(board, from + d, -turn)) add(from + 2*d);
            }
        }
    }
    return moves.filter(move => !inCheck({ board: play(game, move).board, turn }));
}

// Material plus a small bonus for central pawns and knights.
function evaluate(board) {
    const value = [0, 100, 300, 320, 500, 900, 0];
    let score = 0;
    board.forEach((p, i) => {
        const center = 7 - Math.abs(i % 8 - 3.5) - Math.abs(Math.floor(i / 8) - 3.5);
        const bonus = Math.abs(p) <= KNIGHT ? 4 * center : 0;
        score += Math.sign(p) * (value[Math.abs(p)] + bonus);
    });
    return score;
}

// White maximizes the score. Black minimizes it.
function search(game, depth = 3, alpha = -Infinity, beta = Infinity) {
    const moves = legalMoves(game);
    if (!moves.length) return { score: inCheck(game) ? -game.turn * (10000 + depth) : 0 };
    if (depth === 0) return { score: evaluate(game.board) };

    const white = game.turn === 1;
    let best = { score: white ? -Infinity : Infinity };
    for (const move of moves) {
        const { score } = search(play(game, move), depth - 1, alpha, beta);
        if (white ? score > best.score : score < best.score) best = { score, move };
        if (white) alpha = Math.max(alpha, score);
        else beta = Math.min(beta, score);
        if (alpha >= beta) break; // The opponent already has an equal or better option.
    }
    return best;
}
