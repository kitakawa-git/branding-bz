// ビジョンマップの文字幅データを作る（lib/vision-map/metrics/*.json）。
// 画面と PDF で改行位置と「あと○字」の判定を一致させるため、書体ファイルの字幅を先に書き出しておき、
// どちらも同じ表で紙面を組む。public/fonts のファイルを差し替えたら、もう一度実行する。
// 実行: node scripts/build-vision-map-metrics.mjs
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const require = createRequire(import.meta.url)
const fontkit = require('fontkit')
const root = path.join(import.meta.dirname, '..')

const FONTS = ['ZenKakuGothicNew', 'BIZUDPGothic', 'MPLUS1p', 'ZenOldMincho', 'ShipporiMincho']

for (const name of FONTS) {
  const out = {}
  for (const weight of ['Regular', 'Bold']) {
    const font = fontkit.openSync(path.join(root, 'public/fonts', `${name}-${weight}.ttf`))
    const cps = [...font.characterSet].filter((c) => c >= 0x20).sort((a, b) => a - b)
    // 1em（全角）でない文字だけを [文字コード, 1000分率の幅, ...] で持つ
    const widths = []
    for (const cp of cps) {
      const w = Math.round((font.glyphForCodePoint(cp).advanceWidth / font.unitsPerEm) * 1000)
      if (w !== 1000) widths.push(cp, w)
    }
    out[weight.toLowerCase()] = widths
    if (weight === 'Regular') {
      // 書体に入っている文字。「前の区間の終わりからの間隔, 区間の長さ」の繰り返し（36進）
      const ranges = []
      let end = 0
      for (let i = 0; i < cps.length; ) {
        let j = i
        while (j + 1 < cps.length && cps[j + 1] === cps[j] + 1) j++
        ranges.push((cps[i] - end).toString(36), (cps[j] - cps[i] + 1).toString(36))
        end = cps[j] + 1
        i = j + 1
      }
      out.coverage = ranges.join(' ')
    }
  }
  const dir = path.join(root, 'lib/vision-map/metrics')
  mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${name}.json`)
  writeFileSync(file, JSON.stringify(out) + '\n')
  console.log(name, JSON.stringify(out).length)
}
