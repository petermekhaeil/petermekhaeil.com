import { start, advance, status } from './pond-engine.mjs';

const byId = id => document.getElementById(id);
const board = byId('board');
const cells = Array.from(board.children);
const panel = byId('panel');
const accept = byId('accept');
const cancel = byId('cancel');
const undo = byId('undo');
const reset = byId('reset');
const arrows = document.querySelectorAll('[data-dir]');
const key = 'pm:pond:1';
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const colors = ['#fffaf0','#90efbf','#ffdc43','#ffa459','#ff8899','#cc9aff',
  '#6fddff','#ffbcda','#c0f36c','#ffad70','#fff287'];
let state = start();
let previous;
let best = 0;
let mode;

try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Number.isSafeInteger(saved?.best)) best = saved.best;
  const s = saved?.state;
  if (Array.isArray(s?.board) && s.board.length === 16 &&
      s.board.every(n => n === 0 || (n >= 2 && Number.isInteger(Math.log2(n)))) &&
      s.board.some(Boolean) && Number.isSafeInteger(s.score) && Number.isSafeInteger(s.stars) &&
      [0,3,12,15].includes(s.target) && typeof s.continued === 'boolean') state = s;
} catch { /* Storage can be unavailable in private browsing. */ }

function show(next) {
  mode = next;
  panel.hidden = mode === 'play';
  board.inert = !panel.hidden;
  arrows.forEach(button => button.disabled = !panel.hidden);
  undo.disabled = !previous || mode === 'reset';
  reset.disabled = !panel.hidden;
  if (panel.hidden) return;
  panel.querySelector('h2').textContent = {
    win: '2048! You win!', over: 'No moves left', reset: 'Start over?'
  }[mode];
  accept.textContent = mode === 'win' ? 'Keep playing' : 'New game';
  cancel.hidden = mode === 'over' && !previous;
  cancel.textContent = mode === 'over' ? 'Undo' : mode === 'win' ? 'New game' : 'Cancel';
  accept.focus({preventScroll: true});
}

function tile(value) {
  const el = document.createElement('span');
  el.className = 'tile';
  el.style.setProperty('--fill', colors[(Math.log2(value)-1) % colors.length]);
  el.style.setProperty('--size', Math.min(15, 36 / String(value).length) + 'cqw');
  el.textContent = value;
  return el;
}

function draw(turn) {
  const animate = turn && motion.matches;
  const bonus = turn && state.stars > previous.stars;
  cells.forEach((cell, i) => {
    cell.replaceChildren();
    cell.classList.toggle('target', state.target === i);
    const n = state.board[i];
    if (!n) return;
    const el = tile(n);
    cell.append(el);
    if (animate && (turn.merged.includes(i) || i === turn.spawned)) {
      el.animate([{transform:'scale(0)'},{transform:'scale(1.08)'},{transform:'scale(1)'}],
        {duration:135,delay:90,fill:'backwards'});
    }
  });
  if (animate) {
    const rects = cells.map(c => c.getBoundingClientRect());
    for (const {from,to} of turn.moves) {
      const merge = turn.merged.includes(to);
      if (!merge && from === to) continue;
      const el = merge ? tile(previous.board[from]) : cells[to].firstElementChild;
      if (merge) cells[to].append(el);
      const x = rects[from].left - rects[to].left;
      const y = rects[from].top - rects[to].top;
      const animation = el.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],100);
      if (merge) animation.onfinish = () => el.remove();
    }
    if (bonus) byId('duck').animate([{translate:'0 0'},{translate:'0 -18px'},{translate:'0 0'}],360);
  }
  best = Math.max(best, state.score);
  for (const [id, value] of Object.entries({score:state.score,best,stars:state.stars})) {
    byId(id).textContent = value;
  }
  show(status(state));
  const rows = [0,4,8,12].map(i => state.board.slice(i,i+4).map(n => n || 'empty').join(', '));
  const target = ({0:'top left',3:'top right',15:'bottom right',12:'bottom left'})[state.target];
  byId('report').textContent = (bonus ? 'Star collected! ' : '') +
    'Score ' + state.score + '. Star ' + target + '. Rows: ' + rows.join('. ') +
    (mode === 'play' ? '' : '. ' + panel.querySelector('h2').textContent);
  try { localStorage.setItem(key, JSON.stringify({state,best})); } catch {}
}

function move(direction) {
  if (mode !== 'play') return;
  const turn = advance(state, direction);
  if (!turn) return;
  previous = state;
  state = turn.state;
  draw(turn);
}

function restore() {
  if (!previous) return;
  state = previous;
  previous = undefined;
  draw();
  board.focus({preventScroll:true});
}
undo.onclick = restore;
reset.onclick = () => show('reset');
function restart() {
  state = start();
  previous = undefined;
  draw();
  board.focus({preventScroll:true});
}
accept.onclick = () => {
  if (mode !== 'win') return restart();
  state.continued = true;
  draw();
  if (mode === 'play') board.focus({preventScroll:true});
};
cancel.onclick = () => {
  if (mode === 'over') return restore();
  if (mode === 'win') return restart();
  show('play');
  reset.focus({preventScroll:true});
};
arrows.forEach(button => button.onclick = () => move(button.dataset.dir));
window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
  if (mode === 'reset' && event.key === 'Escape') return cancel.click();
  const dir = new Map([['ArrowUp','up'],['ArrowDown','down'],['ArrowLeft','left'],['ArrowRight','right'],
    ['w','up'],['s','down'],['a','left'],['d','right']]).get(event.key);
  if (!dir || mode !== 'play') return;
  event.preventDefault();
  move(dir);
});
let pointer;
board.onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0) return;
  board.setPointerCapture(e.pointerId);
  pointer = e;
};
board.onpointercancel = () => { pointer = null; };
board.onpointerup = e => {
  if (pointer?.pointerId !== e.pointerId) return;
  const dx = e.clientX - pointer.clientX;
  const dy = e.clientY - pointer.clientY;
  pointer = null;
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 18) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
};
draw();
