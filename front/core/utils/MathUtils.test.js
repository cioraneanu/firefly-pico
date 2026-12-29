import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evalMath, sanitizeAmount } from './MathUtils.js'

const typeAmount = (keys) => [...keys].reduce((amount, key) => sanitizeAmount(amount + key), '')

test('sanitizeAmount keeps an operator before a decimal point', () => {
  assert.equal(evalMath(typeAmount('100*.15')).value, 15)
  assert.equal(evalMath(typeAmount('10-.5')).value, 9.5)
  assert.equal(evalMath(typeAmount('200/.5')).value, 400)
})

test('sanitizeAmount keeps only the last repeated operator or decimal point', () => {
  assert.equal(typeAmount('5+*3'), '5*3')
  assert.equal(typeAmount('5.+3'), '5+3')
  assert.equal(typeAmount('5..3'), '5.3')
})
