import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice, parsePrice } from '../src/utils/price.js';

test('parsePrice reads Persian digits and separators', () => {
  assert.equal(parsePrice('۱۲۳٬۴۵۶ تومان'), 123456);
});

test('parsePrice reads Arabic-Indic digits', () => {
  assert.equal(parsePrice('١٢٣,٤٥٦'), 123456);
});

test('parsePrice safely handles empty and null values', () => {
  assert.equal(parsePrice(''), 0);
  assert.equal(parsePrice(null), 0);
});

test('formatPrice uses Persian number formatting', () => {
  assert.equal(formatPrice(123456), new Intl.NumberFormat('fa-IR').format(123456));
});

test('formatPrice clamps invalid and negative values to zero', () => {
  assert.equal(formatPrice(-10), new Intl.NumberFormat('fa-IR').format(0));
  assert.equal(formatPrice('not-a-price'), new Intl.NumberFormat('fa-IR').format(0));
});
