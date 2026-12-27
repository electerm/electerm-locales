import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)

test('the public locale index lists metadata in display order without loading dictionaries', () => {
  const index = require('@electerm/electerm-locales/locale-index.json')
  const files = require('../dist/cjs/list.json')
  assert.deepEqual(index.map(({ id }) => id + '.js'), files)
  for (const { id } of index) {
    const file = require.resolve('@electerm/electerm-locales/cjs/' + id)
    assert.equal(require.cache[file], undefined, id)
  }

  const locales = require('@electerm/electerm-locales')
  assert.deepEqual(index, Object.entries(locales).map(([id, { name, match }]) => ({ id, name, match })))
})
