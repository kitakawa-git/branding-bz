// ビジョンマップの動作テスト。
//
// 実行: npx tsx lib/vision-map/vision-map.test.ts
import assert from 'node:assert/strict'
import { applyConnectPlan, buildConnectPlan, overwrites, type ElementRow } from '../tools/vision-map-connect'
import { loadFontMetrics, VISION_MAP_FONTS } from './fonts'
import { layoutVisionMap } from './layout'
import { parsePastedList } from './parse-list'
import { applyRegistered } from './prefill'
import { sampleVisionMap } from './sample'
import { emptyVisionMap, isBlankVisionMap, missingParts, LAYOUT_IDS, normalizeVisionMap } from './types'

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
const row = (n: number, element_type: string, title: string | null, body: string | null, sort_order = n): ElementRow => ({ id: id(n), element_type, title, body, sort_order })

async function main() {
  // ── 受け取った値の整形 ──
  assert.deepEqual(normalizeVisionMap(null), emptyVisionMap(), '壊れた値は空のマップになる')
  assert.equal(isBlankVisionMap(emptyVisionMap()), true)
  assert.deepEqual(normalizeVisionMap(JSON.parse(JSON.stringify(sampleVisionMap()))), sampleVisionMap(), '保存して読み直しても変わらない')
  const dirty = normalizeVisionMap({
    layout: 'Z', mainColor: 'red;}', logo: { src: 'https://example.com/a.png', width: 1, height: 1 },
    actions: Array.from({ length: 40 }, () => ({ title: 'x'.repeat(999), id: 'not-a-uuid' })),
  })
  assert.equal(dirty.layout, 'A')
  assert.equal(dirty.mainColor, emptyVisionMap().mainColor)
  assert.equal(dirty.logo, null, '外部 URL のロゴは受け取らない')
  assert.equal(dirty.actions.length, 12)
  assert.equal(dirty.actions[0].title.length, 200)
  assert.equal('id' in dirty.actions[0], false)
  assert.deepEqual(missingParts(emptyVisionMap()), ['行動指針', 'バリュー', 'ミッション', 'ビジョン'])

  // ── 一覧の貼り付け ──
  assert.equal(parsePastedList('1行だけ'), null)
  assert.deepEqual(parsePastedList('・早く返す\n・よく聞く')?.map((i) => i.title), ['早く返す', 'よく聞く'])
  assert.deepEqual(parsePastedList('1. 早く返す\n当日中に返事をする\n2. よく聞く：最後まで聞く'), [
    { title: '早く返す', body: '当日中に返事をする' },
    { title: 'よく聞く', body: '最後まで聞く' },
  ])
  assert.deepEqual(parsePastedList('10年後に聞く\n3つ書いて渡す')?.map((i) => i.title), ['10年後に聞く', '3つ書いて渡す'], '数字で始まる文の数字は消さない')

  // ── 紙面 ──
  for (const font of VISION_MAP_FONTS) {
    const metrics = await loadFontMetrics(font.id)
    for (const layout of LAYOUT_IDS) {
      const page = layoutVisionMap({ ...sampleVisionMap(), layout }, metrics, { branded: true })
      assert.deepEqual(page.overflows, [], `見本は ${font.id} の ${layout} に収まる`)
      assert.deepEqual(page.missingChars, [])
      const texts = page.ops.flatMap((o) => (o.k === 'text' ? [o.text] : []))
      assert.ok(texts.includes('branding.bz'))
      assert.ok(page.ops.every((o) => o.k !== 'text' || o.size >= 7), '読めない大きさまで縮めない')
    }
  }
  const metrics = await loadFontMetrics('Zen Kaku Gothic New')
  const plain = layoutVisionMap(sampleVisionMap(), metrics, { branded: false })
  assert.ok(!plain.ops.some((o) => o.k === 'text' && o.text === 'branding.bz'))

  // 型 D：時期と中期ビジョンは任意。中期ビジョンが空なら、途中の道しるべごと出さない
  const road = (patch: object) => {
    const page = layoutVisionMap({ ...sampleVisionMap(), layout: 'D', ...patch }, metrics, { branded: false })
    return { texts: page.ops.flatMap((o) => (o.k === 'text' ? [o.text] : [])), stops: page.ops.filter((o) => o.k === 'circle').length }
  }
  assert.equal(road({}).stops, 3)
  assert.ok(road({}).texts.includes('2037年'))
  const direct = road({ midterm: { when: '3年後', text: '' }, visionWhen: '' })
  assert.equal(direct.stops, 2)
  assert.ok(!direct.texts.includes('3年後') && !direct.texts.includes('中期ビジョン') && direct.texts.includes('ビジョン'))

  // 「あと○字」の分だけ削れば、必ず収まる
  for (const layout of LAYOUT_IDS) {
    const long = { ...sampleVisionMap(), layout, mission: { copy: '使うほど好きになる道具を'.repeat(12), body: '' } }
    const hit = layoutVisionMap(long, metrics, { branded: false }).overflows.find((o) => o.field === 'mission.copy')
    assert.ok(hit && hit.over > 0, `${layout}: 長すぎるミッションを見つける`)
    const cut = { ...long, mission: { copy: long.mission.copy.slice(0, -hit.over), body: '' } }
    assert.deepEqual(layoutVisionMap(cut, metrics, { branded: false }).overflows, [], `${layout}: 言われた字数を削ると収まる`)
  }

  // ── 登録済みの内容の読み込み ──
  const rows = [
    row(1, 'mission', null, 'いまの使命\n\nいまの説明'),
    row(2, 'value', '誠実', '正直に話す'),
    row(3, 'action_guideline', '早く返す', '当日中に'),
    row(4, 'action_guideline', 'よく聞く', null),
  ]
  const company = { name: '株式会社○○', logoUrl: null, mainColor: '#123456', accentColor: null, font: 'Noto Serif JP' }
  const loaded = applyRegistered(emptyVisionMap(), company, rows, null)
  assert.deepEqual(loaded.mission, { copy: 'いまの使命', body: 'いまの説明' })
  assert.deepEqual(loaded.actions.map((a) => a.id), [id(3), id(4)])
  assert.equal(loaded.mainColor, '#123456')
  assert.equal(loaded.accentColor, emptyVisionMap().accentColor)
  assert.equal(loaded.font, 'Zen Old Mincho')

  // ── 反映 ──
  const same = buildConnectPlan(loaded, rows)
  assert.deepEqual(overwrites(same, ['mission', 'vision', 'values', 'actions']), [], '読み込んだだけなら、何も書き換えない')
  assert.deepEqual([same.actions?.insert, same.actions?.update], [[], []])

  const edited = {
    ...loaded,
    actions: [{ id: id(3), title: 'すぐ返す', body: '' }, { title: '先に話す', body: '' }],
  }
  const plan = buildConnectPlan(edited, rows)
  assert.deepEqual(plan.actions, {
    update: [{ id: id(3), title: 'すぐ返す', body: '当日中に', oldTitle: '早く返す' }],
    insert: [{ title: '先に話す', body: '' }],
    untouched: ['よく聞く'],
  }, '題名の変更は同じ行を更新し、説明を空にしても登録は消さず、マップに無い行は残す')
  assert.deepEqual(overwrites(plan, ['actions']), ['actions'])
  assert.deepEqual(overwrites(plan, ['values']), [])
  const other = buildConnectPlan({ ...edited, actions: [{ id: id(9), title: 'よく聞く', body: '' }] }, rows)
  assert.deepEqual(other.actions?.insert, [], '知らない ID は無視して、同じ題名の行に合わせる')

  // 選んだ項目だけを、自社の行にだけ書く。削除は呼ばない
  const calls: { op: string; values?: unknown; where: Record<string, unknown> }[] = []
  const admin = {
    from: () => ({
      update: (values: unknown) => {
        const call = { op: 'update', values, where: {} as Record<string, unknown> }
        calls.push(call)
        const q = { eq: (k: string, v: unknown) => { call.where[k] = v; return q }, error: null }
        return q
      },
      insert: async (values: unknown) => { calls.push({ op: 'insert', values, where: {} }); return { error: null } },
    }),
  }
  await applyConnectPlan(admin as never, 'company-1', plan, rows, ['actions'])
  assert.deepEqual(calls.map((c) => c.op), ['update', 'insert'])
  assert.deepEqual(calls[0].where, { id: id(3), company_id: 'company-1' })
  const inserted = (calls[1].values as { company_id: string; sort_order: number; element_type: string }[])[0]
  assert.deepEqual([inserted.company_id, inserted.element_type, inserted.sort_order], ['company-1', 'action_guideline', 5])

  console.log('vision-map.test.ts: 全ケース pass')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
