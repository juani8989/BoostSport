// Checks the fit ordering. Usage: node --experimental-strip-types scripts/check-affinity.mts
import assert from 'node:assert/strict'
import { affinity, profileWords } from '../lib/affinity.ts'
const brand = profileWords({ kind: 'empresa', orgName: 'Combate Pro', category: 'Equipamiento para deportes de combate', lookingFor: 'Deportistas de boxeo, judo, karate, taekwondo, kickboxing y MMA que compitan y quieran representar la marca.', country: '', city: '', website: '' } as never)
assert.ok(affinity(brand, 'Boxeo · Rosario') > affinity(brand, 'Atletismo · Córdoba'))
assert.ok(affinity(brand, 'Judo · Mendoza') > affinity(brand, 'Natación · Rosario'))
assert.equal(affinity(brand, 'Natación · Rosario'), 0)
console.log('afinidad OK')
