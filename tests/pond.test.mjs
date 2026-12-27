import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slide, advance, start, status } from '../src/games/pond-engine.mjs';

test('a tile merges once per turn, starting at the leading edge', () => {
  const board = [2,2,2,2, 2,2,4,0, 4,0,4,4, 8,0,0,8];
  const result = slide(board, 'left');
  assert.deepEqual(result.next, [4,4,0,0, 4,4,0,0, 8,4,0,0, 16,0,0,0]);
  assert.equal(result.points, 36);
  assert.deepEqual(slide(board,'right').next.slice(8,12), [0,0,4,8]);
  assert.deepEqual(slide(board,'down').next.slice(12), [8,4,8,8]);
  assert.deepEqual(slide(board,'up').next.slice(0,4), [4,4,2,2]);
});

test('only a valid move spawns a tile and landing a merge on the star rotates it', () => {
  const state = start();
  assert.equal(state.board.filter(Boolean).length, 2);
  state.board = [2,2,...Array(14).fill(0)];
  assert.equal(advance(state,'up'), null);
  const {state: next} = advance(state,'left');
  assert.equal(next.board.filter(Boolean).length, 2);
  assert.equal(next.score, 4);
  assert.equal(next.stars, 1);
  assert.equal(next.target, 3);
  assert.equal(state.board[0], 2);
  assert.equal(advance(state,'right').state.stars, 0);
});

test('blocked, playable, won and continued boards', () => {
  const state = {board: [2,4,2,4, 4,2,4,2, 2,4,2,4, 4,2,4,2]};
  assert.equal(status(state), 'over');
  state.board[0] = 4;
  assert.equal(status(state), 'play');
  state.board[15] = 2048;
  assert.equal(status(state), 'win');
  assert.equal(status({...state,continued:true}), 'play');
});
