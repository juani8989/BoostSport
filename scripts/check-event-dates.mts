// Checks the event date helpers. Usage: node --experimental-strip-types scripts/check-event-dates.mts
import assert from 'node:assert/strict'
import { eventEnded, longDate, shortDate, toIsoDate, yearOf } from '../lib/event-date.ts'
const today = new Date(2026, 11, 9)
assert.equal(eventEnded('15 nov 2026', today), true)
assert.equal(eventEnded('5 – 7 dic 2026', today), true)
assert.equal(eventEnded('12 – 14 dic 2026', today), false)
assert.equal(eventEnded('25 ene – 1 feb 2027', today), false)
assert.equal(eventEnded('2026-12-05', today), true)
assert.equal(eventEnded('2026-12-09', today), false)
assert.equal(eventEnded('15 de marzo de 2027', today), false)
assert.equal(eventEnded('a definir', today), false)
assert.equal(toIsoDate('15 de marzo de 2027'), '2027-03-15')
assert.equal(longDate('2027-03-15'), '15 de marzo de 2027')
assert.equal(longDate('15 de marzo de 2027'), '15 de marzo de 2027')
assert.equal(shortDate('2027-03-15'), '15 mar')
assert.equal(yearOf('15 de marzo de 2027'), '2027')
assert.equal(yearOf('2026-12-05'), '2026')
console.log('fechas OK')
