// 実行: npx tsx lib/dream/sheet.test.ts
//
// 夢実現シートの 9×9 配置・正規化・AI提案の差し込み・応答パースを固定する。
import assert from 'node:assert/strict'
import {
  buildGrid,
  countDoneActions,
  countFilledActions,
  countFilledPillars,
  fillSlots,
  normalizeDream,
  normalizePillars,
  parseStringList,
} from './sheet'

// ── normalizePillars ──────────────────────────────
{
  const p = normalizePillars(undefined)
  assert.equal(p.length, 8)
  assert.ok(p.every((x) => x.title === '' && x.actions.length === 8))

  // 欠け・余り・型違いは 8×8 の文字列にそろう
  const q = normalizePillars([{ title: '健康', actions: ['早寝', 3, null] }, null, ...Array(10).fill({ title: 'x' })])
  assert.equal(q.length, 8)
  assert.equal(q[0].title, '健康')
  assert.deepEqual(q[0].actions.slice(0, 3), ['早寝', '', ''])
  assert.equal(q[1].title, '')
  assert.equal(q[7].title, 'x')

  // 達成チェックは、行動が入っているマスだけに残る
  const d = normalizePillars([{ title: 'a', actions: ['走る', ''], done: [true, true, 'yes'] }])
  assert.deepEqual(d[0].done.slice(0, 3), [true, false, false])
  assert.equal(countDoneActions(d), 1)
}

// ── normalizeDream ───────────────────────────────
assert.deepEqual(normalizeDream({ title: '夢', why: 1 }), { title: '夢', why: '', deadline: '' })

// ── buildGrid ──────────────────────────────────
{
  const pillars = normalizePillars(
    Array.from({ length: 8 }, (_, i) => ({
      title: `柱${i + 1}`,
      actions: Array.from({ length: 8 }, (_, j) => `行${i + 1}-${j + 1}`),
    })),
  )
  const g = buildGrid({ title: '夢', why: '', deadline: '' }, pillars)
  assert.equal(g.length, 9)
  assert.ok(g.every((r) => r.length === 9))

  // 中心は夢
  assert.deepEqual(g[4][4], { kind: 'dream', text: '夢' })
  // 中央ブロックの左上＝柱1、右下＝柱8
  assert.equal(g[3][3].text, '柱1')
  assert.equal(g[5][5].text, '柱8')
  // 左上ブロックの中心＝柱1（中央ブロックで同じ位置）
  assert.deepEqual(g[1][1], { kind: 'pillar', text: '柱1', pillar: 0 })
  assert.deepEqual(g[0][0], { kind: 'action', text: '行1-1', pillar: 0, action: 0, done: false })
  // 右下ブロックの中心＝柱8
  assert.equal(g[7][7].text, '柱8')
  // 左上ブロックの左上＝柱1の行動1、右下＝柱1の行動8
  assert.equal(g[0][0].text, '行1-1')
  assert.equal(g[2][2].text, '行1-8')
  // 右上ブロック（柱3）の真ん中の右＝行動5
  assert.equal(g[1][8].text, '行3-5')

  // 柱は中央ブロックと周りのブロックの2か所、夢は1か所、行動は64か所
  const flat = g.flat()
  assert.equal(flat.filter((c) => c.kind === 'dream').length, 1)
  assert.equal(flat.filter((c) => c.kind === 'pillar').length, 16)
  assert.equal(flat.filter((c) => c.kind === 'action').length, 64)

  assert.equal(countFilledActions(pillars), 64)
  assert.equal(countFilledPillars(pillars), 8)
}

// ── fillSlots ──────────────────────────────────
assert.deepEqual(fillSlots(['A', '', '', 'B'], ['C', 'D'], false), ['A', 'C', 'D', 'B'])
// 足りなければ空欄のまま
assert.deepEqual(fillSlots(['', '', ''], ['C'], false), ['C', '', ''])
// 既存と同じ提案は入れない
assert.deepEqual(fillSlots(['A', ''], ['A', 'B'], false), ['A', 'B'])
// 上書き
assert.deepEqual(fillSlots(['A', 'B'], ['C', 'D'], true), ['C', 'D'])
// 上書きで提案が足りないところは元のまま
assert.deepEqual(fillSlots(['A', 'B'], ['C'], true), ['C', 'B'])

// ── parseStringList ─────────────────────────────
assert.deepEqual(parseStringList('{"pillars":["a"," b ",3,""]}', 'pillars'), ['a', 'b'])
assert.deepEqual(parseStringList('```json\n{"actions":["x"]}\n```', 'actions'), ['x'])
assert.deepEqual(parseStringList('以下です。\n["p","q"]', 'pillars'), ['p', 'q'])
assert.equal(parseStringList('not json', 'pillars'), null)
assert.equal(parseStringList('{"other":[]}', 'pillars'), null)

console.log('sheet.test.ts: OK')
