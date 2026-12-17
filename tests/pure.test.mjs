import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colognePhonetic } from '../api/phonetic.js';
import { isoFromCountry } from '../api/country_codes.js';

test('Kölner Phonetik: Müller und Mueller klingen gleich', () => {
  assert.equal(colognePhonetic('Müller'), colognePhonetic('Mueller'));
  assert.equal(colognePhonetic(''), '');
});

test('Ländername -> ISO-Code', () => {
  assert.equal(isoFromCountry('Deutschland'), 'DE');
});
