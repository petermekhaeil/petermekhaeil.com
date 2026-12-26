// Indices run from the leading edge of each lane towards the trailing edge.
const lanes = {
  left:  (r, i) => 4 * r + i,
  right: (r, i) => 4 * r + 3 - i,
  up:    (r, i) => 4 * i + r,
  down:  (r, i) => 12 - 4 * i + r
};

export function slide(board, direction) {
  const at = lanes[direction];
  const next = Array(16).fill(0);
  const moves = [];
  const merged = [];
  let points = 0;
  for (let r = 0; r < 4; r++) {
    const row = [0, 1, 2, 3].map(i => at(r, i)).filter(i => board[i]);
    for (let i = 0, j = 0; i < row.length; i++, j++) {
      const from = row[i];
      const to = at(r, j);
      moves.push({ from, to });
      next[to] = board[from];
      if (board[from] === board[row[i + 1]]) {
        moves.push({ from: row[++i], to });
        next[to] *= 2;
        points += next[to];
        merged.push(to);
      }
    }
  }
  if (!moves.some(m => m.from !== m.to)) return null;
  return { next, moves, merged, points };
}

function spawn(board) {
  const empty = board.map((n, i) => n ? -1 : i).filter(i => i >= 0);
  const index = empty[Math.floor(Math.random() * empty.length)];
  board[index] = Math.random() < 0.9 ? 2 : 4;
  return index;
}

export function start() {
  const board = Array(16).fill(0);
  spawn(board);
  spawn(board);
  return { board, score: 0, stars: 0, target: 0, continued: false };
}

export function advance(state, direction) {
  const turn = slide(state.board, direction);
  if (!turn) return null;
  const caught = turn.merged.includes(state.target);
  // Rotate around the pond's corners, where merges are always possible.
  const corners = [0, 3, 15, 12];
  const target = caught ? corners[(corners.indexOf(state.target) + 1) % 4] : state.target;
  const spawned = spawn(turn.next);
  return {
    ...turn, spawned,
    state: {
      board: turn.next, score: state.score + turn.points,
      stars: state.stars + Number(caught), target, continued: state.continued
    }
  };
}

export function status(state) {
  if (!state.continued && Math.max(...state.board) >= 2048) return 'win';
  if (state.board.includes(0)) return 'play';
  return slide(state.board, 'left') || slide(state.board, 'up') ? 'play' : 'over';
}
