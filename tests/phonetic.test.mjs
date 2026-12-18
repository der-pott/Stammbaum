import test from 'node:test';
import assert from 'node:assert/strict';
import { colognePhonetic, phoneticKey } from '../api/phonetic.js';

test('colognePhonetic: Meyer and Maier share a code', () => {
  assert.equal(colognePhonetic('Meyer'), colognePhonetic('Maier'));
});

test('colognePhonetic: known reference value', () => {
  assert.equal(colognePhonetic('Müller-Lüdenscheidt'), '65752682');
});

test('phoneticKey: returns a string for given and surname', () => {
  assert.equal(typeof phoneticKey('Karl', 'Meyer'), 'string');
});
