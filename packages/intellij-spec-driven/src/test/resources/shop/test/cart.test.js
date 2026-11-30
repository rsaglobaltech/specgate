import { test } from 'node:test';
import assert from 'node:assert';
import { Cart } from '../src/cart.js';

test('REQ-002 one item added', () => {
  const c = new Cart();
  c.add('book', 10);
  assert.equal(c.count, 1);
});
