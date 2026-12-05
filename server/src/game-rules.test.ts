import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyBoard, getOutcome, getWinner } from './game-rules.js';

test('creates an empty nine-cell board', () => {
  assert.deepEqual(createEmptyBoard(), Array<null>(9).fill(null));
});

test('detects a win in a row, column, or diagonal', () => {
  const winningBoards = [
    ['X', 'X', 'X', 'O', null, 'O', null, null, null],
    ['O', 'X', null, 'O', 'X', null, 'O', null, 'X'],
    ['X', 'O', null, null, 'X', 'O', null, null, 'X'],
  ] as const;

  for (const board of winningBoards) {
    assert.ok(getWinner([...board]));
    assert.equal(getOutcome([...board]).status, 'won');
  }
});

test('only reports a draw when every square is full and no one won', () => {
  assert.deepEqual(
    getOutcome(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']),
    { status: 'draw', winner: null, endReason: 'draw' }
  );
  assert.equal(getOutcome(createEmptyBoard()).status, 'playing');
});
