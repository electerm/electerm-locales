/**
 * build to json6
 */

import fs from 'fs'
import pkg from 'shelljs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'
import json5 from 'json5'

const { rm, mkdir } = pkg
const cwd = process.cwd()
const p = resolve(cwd, 'locales')
const dist = resolve(cwd, 'dist')
const esm = resolve(dist, 'esm')
const cjs = resolve(dist, 'cjs')

// Display order for consumers (e.g. the language dropdown in electerm):
// English and Simplified Chinese first, then the rest by total speakers desc.
// Any locale not listed here is appended after these, alphabetically.
const langOrder = [
  'en_us',
  'zh_cn',
  'zh_tw',
  'es_es',
  'fr_fr',
  'ar_ar',
  'pt_br',
  'ru_ru',
  'id_id',
  'de_de',
  'ja_jp',
  'tr_tr',
  'ko_kr',
  'pl_pl',
  'hu_hu'
]

function flattenLangObject (obj) {
  return Object.keys(obj).reduce((pre, k) => {
    const v = obj[k]
    return {
      ...pre,
      ...v
    }
  }, {})
}

function sortLocaleFiles (files) {
  const rank = f => {
    const i = langOrder.indexOf(f.replace('.js', ''))
    return i === -1 ? langOrder.length : i
  }
  return files.slice().sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
}

async function run () {
  rm('-rf', dist)
  mkdir(dist)
  mkdir(esm)
  mkdir(cjs)
  const list = sortLocaleFiles(fs.readdirSync(p).filter(f => f.endsWith('.js')))
  const prefix = 'module.exports=exports.default='
  const localeIndex = []
  let esmStr = ''
  let cjsExports = ''
  for (const f of list) {
    const id = f.replace('.js', '')
    const pp = resolve(p, f)
    const js = await import(pathToFileURL(pp).href)
    const { name, match } = js.default
    localeIndex.push({ id, name, match })
    js.default.lang = flattenLangObject(js.default.lang)
    const tt = resolve(cjs, f)
    fs.writeFileSync(tt, prefix + json5.stringify(js.default))
    const tt1 = resolve(esm, f.replace('.js', '.mjs'))
    const pref = `export const ${id} = `
    fs.writeFileSync(tt1, pref + json5.stringify(js.default) + '\nexport default ' + json5.stringify(js.default))
    esmStr += `export * from './${f.replace('.js', '.mjs')}'\n`
    cjsExports += `module.exports.${id} = require('./${f}')\n`
  }
  fs.writeFileSync(resolve(cjs, 'list.json'), JSON.stringify(list))
  fs.writeFileSync(resolve(dist, 'locale-index.json'), JSON.stringify(localeIndex))
  const ap1 = resolve(esm, 'index.mjs')
  fs.writeFileSync(ap1, esmStr)
  const cjsPackageJson = {
    type: 'commonjs'
  }
  fs.writeFileSync(resolve(cjs, 'package.json'), JSON.stringify(cjsPackageJson, null, 2))
  fs.writeFileSync(resolve(cjs, 'index.js'), cjsExports)
  fs.writeFileSync(resolve(esm, 'index.mjs'), esmStr + '\nexport { default } from \'./en_us.mjs\'\n')
}

run()
