// 夢実現シート（ポータルの社員向け機能・9×9 の目標展開シート）の共通ロジック。
// 画面・API・PDF のすべてがここを通すことで、柱と行動の並び（どのマスに何が入るか）を1か所で決める。
//
// データの形（public.dream_sheets）:
//   title / why / deadline … 中心に置く夢（title 必須・why / deadline は任意）
//   pillars … 夢を実現するための8つの柱。各柱に8つの行動（actions）と、その達成チェック（done）。
//             常に 8×8 に正規化して扱う
//
// 9×9 の配置:
//   中央の3×3ブロック＝中心に夢、周りに8つの柱。
//   周りの8ブロック＝中央ブロックで柱 k が置かれた位置と同じ方角のブロックに、柱 k を中心として8つの行動。

export const PILLAR_COUNT = 8
export const ACTION_COUNT = 8

/** 1つの柱（中心の夢を支える要素）と、その実現のための8つの行動・達成チェック */
export type DreamPillar = { title: string; actions: string[]; done: boolean[] }

/** 中心に置く夢 */
export type DreamCore = { title: string; why: string; deadline: string }

export const EMPTY_DREAM: DreamCore = { title: '', why: '', deadline: '' }

function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

/** 保存データ（欠け・余り・型違いを含みうる）を必ず 8柱×8行動 の形にそろえる */
export function normalizePillars(raw: unknown): DreamPillar[] {
  const arr = Array.isArray(raw) ? raw : []
  return Array.from({ length: PILLAR_COUNT }, (_, i) => {
    const p = (arr[i] ?? {}) as { title?: unknown; actions?: unknown; done?: unknown }
    const actions = Array.isArray(p.actions) ? p.actions : []
    const done = Array.isArray(p.done) ? p.done : []
    const texts = Array.from({ length: ACTION_COUNT }, (_, j) => str(actions[j]))
    return {
      title: str(p.title),
      actions: texts,
      // 空欄の行動に達成チェックだけ残っていても意味がないので外す
      done: texts.map((t, j) => done[j] === true && t.trim() !== ''),
    }
  })
}

export function normalizeDream(raw: unknown): DreamCore {
  const d = (raw ?? {}) as Record<string, unknown>
  return { title: str(d.title), why: str(d.why), deadline: str(d.deadline) }
}

/**
 * 3×3 のマス番号（0〜8、左上から右へ）のうち、柱 k を置く位置。中央(4)は夢／柱の中心なので使わない。
 * 柱1を左上に置き、時計回りではなく読み順（左上→右下）に並べる。
 */
export const PILLAR_POSITIONS = [0, 1, 2, 3, 5, 6, 7, 8] as const

/** 3×3 のマス番号 → そのマスに入る柱（または行動）の番号。中央は null */
export function slotIndexAt(cell: number): number | null {
  const idx = PILLAR_POSITIONS.indexOf(cell as (typeof PILLAR_POSITIONS)[number])
  return idx === -1 ? null : idx
}

export type GridCell =
  | { kind: 'dream'; text: string }
  | { kind: 'pillar'; text: string; pillar: number }
  | { kind: 'action'; text: string; pillar: number; action: number; done: boolean }

/**
 * 9×9 の全マスを行ごとに返す（81マス）。PDF と画面の両方がこれで描く。
 * block = 3×3 ブロックの番号（0〜8）、cell = ブロック内のマス番号（0〜8）。
 */
export function buildGrid(dream: DreamCore, pillars: DreamPillar[]): GridCell[][] {
  const rows: GridCell[][] = []
  for (let r = 0; r < 9; r++) {
    const row: GridCell[] = []
    for (let c = 0; c < 9; c++) {
      const block = Math.floor(r / 3) * 3 + Math.floor(c / 3)
      const cell = (r % 3) * 3 + (c % 3)
      row.push(cellAt(dream, pillars, block, cell))
    }
    rows.push(row)
  }
  return rows
}

export function cellAt(dream: DreamCore, pillars: DreamPillar[], block: number, cell: number): GridCell {
  if (block === 4) {
    // 中央ブロック: 中心に夢、周りに柱
    const p = slotIndexAt(cell)
    if (p === null) return { kind: 'dream', text: dream.title }
    return { kind: 'pillar', text: pillars[p]?.title ?? '', pillar: p }
  }
  // 周りのブロック: 中央ブロックで同じ位置にある柱を中心に置き、周りに行動
  const p = slotIndexAt(block)!
  const a = slotIndexAt(cell)
  if (a === null) return { kind: 'pillar', text: pillars[p]?.title ?? '', pillar: p }
  return { kind: 'action', text: pillars[p]?.actions[a] ?? '', pillar: p, action: a, done: pillars[p]?.done[a] ?? false }
}

/** 埋まっている行動の数（0〜64） */
export function countFilledActions(pillars: DreamPillar[]): number {
  return pillars.reduce((n, p) => n + p.actions.filter((a) => a.trim()).length, 0)
}

/** 達成チェックの付いた行動の数 */
export function countDoneActions(pillars: DreamPillar[]): number {
  return pillars.reduce((n, p) => n + p.done.filter(Boolean).length, 0)
}

export function countFilledPillars(pillars: DreamPillar[]): number {
  return pillars.filter((p) => p.title.trim()).length
}

/**
 * AI の提案で空欄だけを埋める。すでに入っている言葉は消さない（overwrite=true のときだけ全部差し替える）。
 * 提案が足りないときは、足りない分を空欄のまま残す。
 */
export function fillSlots(current: string[], suggested: string[], overwrite: boolean): string[] {
  const queue = suggested.map((s) => s.trim()).filter(Boolean)
  // 空欄だけ埋めるときは、すでに入っている言葉と同じ提案を除く
  const existing = new Set(current.map((s) => s.trim()).filter(Boolean))
  const pool = overwrite ? queue : queue.filter((s) => !existing.has(s))
  return current.map((v, i) => {
    if (overwrite) return pool[i] ?? v
    if (v.trim()) return v
    return pool.shift() ?? ''
  })
}

/**
 * AI の応答（JSON のみを求めているが、コードブロックや前置きが付くことがある）から
 * 文字列配列を取り出す。key のオブジェクト形・素の配列のどちらでも受ける。
 */
export function parseStringList(text: string, key: string): string[] | null {
  let s = text.trim()
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (fenced) s = fenced[1]
  const start = s.search(/[[{]/)
  if (start > 0) s = s.slice(start)
  try {
    const parsed = JSON.parse(s)
    const list = Array.isArray(parsed) ? parsed : parsed?.[key]
    if (!Array.isArray(list)) return null
    return list.filter((v): v is string => typeof v === 'string').map((v) => v.trim()).filter(Boolean)
  } catch {
    return null
  }
}
