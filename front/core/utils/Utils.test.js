import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ellipsizeText } from './Utils.js'

test('ellipsizeText keeps short text unchanged', () => {
  assert.equal(ellipsizeText('abc', 20), 'abc')
  assert.equal(ellipsizeText('a'.repeat(100)), 'a'.repeat(100))
})

test('ellipsizeText cuts ASCII text to 100 characters by default', () => {
  assert.equal(ellipsizeText('a'.repeat(101)), 'a'.repeat(100) + '...')
  assert.equal(ellipsizeText('a'.repeat(150)), 'a'.repeat(100) + '...')
})

test('ellipsizeText does not split a surrogate pair', () => {
  assert.equal(ellipsizeText('a'.repeat(19) + '\u{1F600}tail', 20), 'a'.repeat(19) + '...')
})

test('ellipsizeText keeps a whole surrogate pair inside the limit', () => {
  assert.equal(ellipsizeText('a'.repeat(18) + '\u{1F600}tail', 20), 'a'.repeat(18) + '\u{1F600}...')
})
