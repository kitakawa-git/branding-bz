// ビジョンマップの紙面を組む。A3 横（1190.55 × 841.89pt）の上に、図形と「1行ずつの文字」を並べた一覧を返す。
//
// 画面のプレビュー（SVG）と PDF は、どちらもこの一覧をそのまま描くだけにする。
// 別々に組むと改行がずれ、「あと○字削る」と実際の PDF が食い違うため。
//
// 文字は入りきらなくても縮めない。入る分だけ描き、あふれた字数を overflows で返す
// （ミッションとビジョンのコピーだけは、短いときに一段大きくする。小さいほうの大きさより下げることはない）。
import type { FontMetrics } from './fonts'
import { charsOver, measureText, wrapDetailed } from './text'
import type { VisionMapData, VisionMapItem } from './types'

export const PAGE_W = 1190.55
export const PAGE_H = 841.89

export type Op =
  | { k: 'rect'; x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number }
  | { k: 'path'; d: string; fill: string }
  | { k: 'text'; x: number; y: number; size: number; bold: boolean; fill: string; anchor: 'start' | 'middle' | 'end'; text: string }
  | { k: 'image'; x: number; y: number; w: number; h: number }

export type Overflow = {
  /** 入力欄との対応づけ。例: actions.3.title */
  field: string
  /** 画面に出す名前。例: 行動指針 4 の題名 */
  label: string
  /** 削る文字数 */
  over: number
}

export type VisionMapPage = {
  ops: Op[]
  overflows: Overflow[]
  /** あふれている場所（プレビューで枠を出す）。PDF には描かない */
  marks: { x: number; y: number; w: number; h: number }[]
  /** 選んだ書体に入っていない文字 */
  missingChars: string[]
}

export type LayoutOptions = {
  /** Free のとき、隅に小さく branding.bz を入れる */
  branded: boolean
  /** 空の欄に、薄い字で名前を出す（プレビュー用。PDF では使わない） */
  placeholders?: boolean
}

type Box = { x: number; y: number; w: number; h: number }
type Align = 'start' | 'middle'

const INK = '#1b1c20'
const SUB = '#4a4c54'
const M = 34

// ── 色 ─────────────────────────────────────────

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

export function mix(a: string, b: string, t: number): string {
  const x = rgb(a)
  const y = rgb(b)
  return toHex(x.map((v, i) => v * t + y[i] * (1 - t)))
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// ── 文字を積む ──────────────────────────────────

type Part = {
  field: string
  label: string
  text: string
  /** 大きい順。上から試して入った大きさを使い、どれも入らなければ最後の大きさで「あと○字」を出す */
  sizes: number[]
  bold?: boolean
  color: string
  /** 行送り（文字の大きさに対する倍率） */
  lead?: number
  maxLines?: number
  heading?: boolean
  /** 前の部品との間隔 */
  gap?: number
  placeholder?: string
}

class Page {
  ops: Op[] = []
  overflows: Overflow[] = []
  marks: Box[] = []
  missing = new Set<string>()

  constructor(
    readonly m: FontMetrics,
    readonly o: LayoutOptions,
  ) {}

  /** 書体に無い文字を調べる。全角チルダだけは波ダッシュに置き換えられる */
  clean(text: string): string {
    let out = ''
    for (const ch of text) {
      if (ch === '\n' || this.m.has(ch)) out += ch
      else if (ch === '～' && this.m.has('〜')) out += '〜'
      else {
        this.missing.add(ch)
        out += ch
      }
    }
    return out
  }

  line(text: string, x: number, top: number, size: number, lead: number, bold: boolean, fill: string, anchor: 'start' | 'middle' | 'end') {
    if (!text) return
    // 行の箱の中央に、文字の箱（上 0.88 / 下 0.12）を置いたときのベースライン
    this.ops.push({ k: 'text', x, y: top + (size * lead - size) / 2 + size * 0.88, size, bold, fill, anchor, text })
  }

  /** 1行だけの決まり文句 */
  label(text: string, x: number, top: number, size: number, fill: string, anchor: 'start' | 'middle' | 'end' = 'start', bold = true) {
    this.line(text, x, top, size, 1, bold, fill, anchor)
  }

  /** 部品を1つだけ置くとしたら、どの大きさになるか。並べて見せるものの大きさをそろえるときに使う */
  sizeFor(part: Part, box: Box): number {
    const text = this.clean(part.text)
    if (!text.trim()) return part.sizes[0]
    const lead = part.lead ?? (part.heading ? 1.35 : 1.6)
    return this.pickSize(text, part, part.sizes, box.w, (size) =>
      Math.min(part.maxLines ?? Infinity, Math.floor((box.h + 0.5) / (size * lead))))
  }

  /** 箱の中に部品を上から積む。戻り値は使った高さ */
  stack(box: Box, parts: Part[], align: Align = 'start', valign: 'top' | 'middle' = 'top'): number {
    // 見出しを大きくしたせいで説明があふれるなら、見出しを一段下げて組み直す
    const steps = Math.max(...parts.map((p) => p.sizes.length))
    let plan = this.plan(box, parts, 0)
    for (let skip = 1; skip < steps && plan.overflows.length; skip++) plan = this.plan(box, parts, skip)

    this.overflows.push(...plan.overflows)
    if (plan.overflows.length) this.marks.push(box)
    let y = valign === 'middle' ? box.y + Math.max(0, (box.h - plan.used) / 2) : box.y
    const x = align === 'middle' ? box.x + box.w / 2 : box.x
    for (const d of plan.done) {
      y += d.gap
      for (const l of d.lines) {
        this.line(l, x, y, d.size, d.lead, d.bold, d.color, align)
        y += d.size * d.lead
      }
    }
    return plan.used
  }

  /** skip = 使わない「大きいほうの大きさ」の数 */
  private plan(box: Box, parts: Part[], skip: number) {
    const done: { lines: string[]; size: number; lead: number; gap: number; bold: boolean; color: string }[] = []
    const overflows: Overflow[] = []
    let used = 0
    for (const part of parts) {
      let text = this.clean(part.text)
      let color = part.color
      if (!text.trim()) {
        if (!part.placeholder || !this.o.placeholders) continue
        text = part.placeholder
        color = part.color === INK || part.color === SUB ? '#b4b5ba' : mix(part.color, '#808080', 0.45)
      }
      const bold = !!part.bold
      const lead = part.lead ?? (part.heading ? 1.35 : 1.6)
      const gap = done.length ? part.gap ?? 0 : 0
      const sizes = part.sizes.slice(Math.min(skip, part.sizes.length - 1))
      const room = (size: number) =>
        Math.max(0, Math.min(part.maxLines ?? Infinity, Math.floor((box.h - used - gap + 0.5) / (size * lead))))
      const size = this.pickSize(text, part, sizes, box.w, room)
      let { lines } = wrapDetailed(text, { size, bold, maxWidth: box.w, heading: part.heading, maxLines: room(size) }, this.m)
      const cap = room(size)
      if (lines.length > cap) {
        const over = charsOver(text, cap, { size, bold, maxWidth: box.w, heading: part.heading }, this.m)
        overflows.push({ field: part.field, label: part.label, over })
        lines = lines.slice(0, cap)
      }
      if (!lines.length) continue
      used += gap + lines.length * size * lead
      done.push({ lines, size, lead, gap, bold, color })
    }
    return { done, used, overflows }
  }

  /** 大きいほうから順に、語の途中で切らずに入る大きさ → とにかく入る大きさ → いちばん小さい大きさ */
  private pickSize(text: string, part: Part, sizes: number[], maxWidth: number, room: (size: number) => number): number {
    const tried = sizes.map((size) => {
      const r = wrapDetailed(text, { size, bold: !!part.bold, maxWidth, heading: part.heading, maxLines: room(size) }, this.m)
      return { size, ok: r.lines.length <= room(size), split: r.split }
    })
    return (tried.find((t) => t.ok && !t.split) ?? tried.find((t) => t.ok))?.size ?? sizes[sizes.length - 1]
  }

  rect(b: Box, fill: string, r = 0, stroke?: string, sw = 0.75) {
    this.ops.push({ k: 'rect', ...b, r, fill, ...(stroke ? { stroke, sw } : {}) })
  }

  triangle(cx: number, cy: number, dir: 'right' | 'left' | 'down', size: number, fill: string) {
    const s = size / 2
    const t = size * 0.42
    const pts =
      dir === 'right' ? [[cx - t, cy - s], [cx + t, cy], [cx - t, cy + s]]
      : dir === 'left' ? [[cx + t, cy - s], [cx - t, cy], [cx + t, cy + s]]
      : [[cx - s, cy - t], [cx + s, cy - t], [cx, cy + t]]
    const f = (n: number) => n.toFixed(2)
    this.ops.push({ k: 'path', d: `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(' L')} Z`, fill })
  }

  logo(d: VisionMapData, x: number, cy: number, maxW: number, maxH: number): number {
    if (!d.logo) return 0
    const k = Math.min(maxW / d.logo.width, maxH / d.logo.height)
    const w = d.logo.width * k
    const h = d.logo.height * k
    this.ops.push({ k: 'image', x, y: cy - h / 2, w, h })
    return w
  }
}

type Theme = { main: string; onMain: string; accent: string; question: string; tint: string; tint2: string; hair: string }

function themeOf(d: VisionMapData): Theme {
  const main = d.mainColor
  const accent = d.accentColor
  return {
    main,
    onMain: contrast(main, '#ffffff') >= 3 ? '#ffffff' : INK,
    accent,
    // 問いは小さい文字なので、差し色が薄いときは墨色にする
    question: contrast(accent, '#ffffff') >= 3 ? accent : INK,
    tint: mix(main, '#ffffff', 0.065),
    tint2: mix(main, '#ffffff', 0.15),
    hair: mix(main, '#ffffff', 0.24),
  }
}

const filled = (list: VisionMapItem[]) =>
  list.map((it, i) => ({ ...it, i })).filter((it) => it.title.trim() || it.body.trim())

/** 入力がまだ無いときは、プレビューの骨組みとして空の枠を n 個見せる */
function visible(list: VisionMapItem[], o: LayoutOptions, n: number) {
  const f = filled(list)
  if (f.length || !o.placeholders) return f
  return Array.from({ length: n }, (_, i) => ({ title: '', body: '', i }))
}

const itemParts = (
  kind: 'actions' | 'values',
  it: VisionMapItem & { i: number },
  size: { title: number; body: number; titleLines: number },
): Part[] => {
  const name = `${kind === 'actions' ? '行動指針' : 'バリュー'} ${it.i + 1}`
  return [
    {
      field: `${kind}.${it.i}.title`, label: `${name} の題名`, text: it.title, sizes: [size.title], bold: true,
      color: INK, heading: true, maxLines: size.titleLines, placeholder: name,
    },
    { field: `${kind}.${it.i}.body`, label: `${name} の説明`, text: it.body, sizes: [size.body], color: SUB, gap: size.body * 0.35 },
  ]
}

const formulaOf = (d: VisionMapData) => {
  const factors = d.formula.factors.map((text, i) => ({ text, i })).filter((f) => f.text.trim())
  return factors.length >= 2 ? { factors, result: d.formula.result } : null
}

/** 掛け算。上段に A × B × C、下段に ＝ 結果。高さは FORMULA_H 固定 */
const FORMULA_H = 76
function drawFormula(p: Page, d: VisionMapData, t: Theme, box: Box) {
  const f = formulaOf(d)
  if (!f) return
  const gap = 20
  const w = (box.w - gap * (f.factors.length - 1)) / f.factors.length
  const h = 38
  f.factors.forEach((it, n) => {
    const x = box.x + n * (w + gap)
    p.rect({ x, y: box.y, w, h }, '#ffffff', 3, t.hair)
    p.stack(
      { x: x + 5, y: box.y + 2, w: w - 10, h: h - 4 },
      [{ field: `formula.factors.${it.i}`, label: `掛け算の ${it.i + 1} つ目`, text: it.text, sizes: [14, 12], bold: true, color: INK, heading: true, lead: 1.3, maxLines: 2 }],
      'middle', 'middle',
    )
    if (n) p.label('×', x - gap / 2, box.y + h / 2 - 7, 14, INK, 'middle')
  })
  const y = box.y + h + 7
  p.rect({ x: box.x, y, w: box.w, h: FORMULA_H - h - 7 }, t.main, 3)
  p.stack(
    { x: box.x + 10, y: y + 2, w: box.w - 20, h: FORMULA_H - h - 11 },
    [{ field: 'formula.result', label: '掛け算の答え', text: f.result.trim() ? `＝ ${f.result.trim()}` : '', sizes: [15], bold: true, color: t.onMain, lead: 1.4, maxLines: 1, placeholder: '＝ 答え' }],
    'middle', 'middle',
  )
}

function drawFooter(p: Page) {
  if (p.o.branded) p.label('branding.bz', PAGE_W - M, PAGE_H - 21, 8, '#8a8c94', 'end', false)
}

// ── 型 A：行動からたどる ─────────────────────────────

/** 行動指針の数で、列の数と文字の大きさを決める（文字量では変えない） */
function actionGrid(n: number): { cols: number; rows: number; title: number; body: number; titleLines: number } {
  if (n <= 3) return { cols: 1, rows: Math.max(n, 1), title: 22, body: 14, titleLines: 2 }
  if (n === 4) return { cols: 2, rows: 2, title: 19.5, body: 13, titleLines: 2 }
  if (n <= 6) return { cols: 2, rows: 3, title: 17.5, body: 12.5, titleLines: 2 }
  if (n <= 8) return { cols: 2, rows: 4, title: 16, body: 11, titleLines: 2 }
  return { cols: 3, rows: Math.ceil(n / 3), title: 14, body: 10, titleLines: 2 }
}

function drawActionCell(p: Page, t: Theme, box: Box, it: VisionMapItem & { i: number }, s: { title: number; body: number; titleLines: number }, pad: number) {
  p.rect(box, '#ffffff', 4)
  const mark = s.title * 0.72
  const inner = { x: box.x + pad + mark + 9, y: box.y + pad, w: box.w - pad * 2 - mark - 9, h: box.h - pad * 2 }
  const before = p.ops.length
  p.stack(inner, itemParts('actions', it, s), 'start', 'middle')
  // チェック欄は、題名の1行目の高さにそろえる
  const first = p.ops.slice(before).find((o) => o.k === 'text')
  const base = first && first.k === 'text' ? first.y : inner.y + s.title
  p.rect({ x: box.x + pad, y: base - s.title * 0.38 - mark / 2, w: mark, h: mark }, '#ffffff', 1.5, t.accent, 1.4)
}

function layoutA(p: Page, d: VisionMapData, t: Theme) {
  drawPlainHeader(p, d)
  const top = 82
  const bottom = PAGE_H - M
  const rightW = 372
  const gutter = 108
  const leftW = PAGE_W - M * 2 - rightW - gutter
  const lowerH = 222
  const vGap = 58
  const upperH = bottom - top - lowerH - vGap
  const rightX = PAGE_W - M - rightW

  // 行動指針
  p.rect({ x: M, y: top, w: leftW, h: upperH }, t.tint, 6)
  p.label('行動指針', M + 22, top + 18, 16, INK)
  const acts = visible(d.actions, p.o, 5)
  const g = actionGrid(acts.length)
  const gap = 9
  const area = { x: M + 16, y: top + 46, w: leftW - 32, h: upperH - 46 - 16 }
  const cw = (area.w - gap * (g.cols - 1)) / g.cols
  const ch = (area.h - gap * (g.rows - 1)) / g.rows
  acts.forEach((it, n) => {
    const box = { x: area.x + (n % g.cols) * (cw + gap), y: area.y + Math.floor(n / g.cols) * (ch + gap), w: cw, h: ch }
    drawActionCell(p, t, box, it, g, g.rows >= 4 ? 8 : 12)
  })

  // バリュー
  p.rect({ x: rightX, y: top, w: rightW, h: upperH }, t.tint, 6)
  p.label('バリュー', rightX + 22, top + 18, 16, INK)
  const formula = formulaOf(d)
  const vBox = { x: rightX + 22, y: top + 48, w: rightW - 44, h: upperH - 48 - 18 - (formula ? FORMULA_H + 14 : 0) }
  drawValueRows(p, d, t, vBox)
  if (formula) drawFormula(p, d, t, { x: vBox.x, y: top + upperH - 18 - FORMULA_H, w: vBox.w, h: FORMULA_H })

  // ミッション
  const lowerY = top + upperH + vGap
  p.rect({ x: rightX, y: lowerY, w: rightW, h: lowerH }, t.tint, 6)
  p.label('ミッション', rightX + 22, lowerY + 18, 16, INK)
  p.stack(
    { x: rightX + 22, y: lowerY + 46, w: rightW - 44, h: lowerH - 46 - 16 },
    [
      { field: 'mission.copy', label: 'ミッションのコピー', text: d.mission.copy, sizes: [34, 28, 22], bold: true, color: INK, heading: true, maxLines: 3, placeholder: 'ミッションのコピー' },
      { field: 'mission.body', label: 'ミッションの説明', text: d.mission.body, sizes: [12], color: SUB, gap: 9 },
    ],
  )

  // ビジョン
  p.rect({ x: M, y: lowerY, w: leftW, h: lowerH }, t.main, 6)
  p.label('ビジョン', M + 26, lowerY + 20, 16, t.onMain)
  const mid = d.midterm.text.trim() !== ''
  const midW = 188
  const vw = leftW - 52 - (mid ? midW + 44 : 0)
  p.stack(
    { x: M + 26, y: lowerY + 50, w: vw, h: lowerH - 50 - 18 },
    [
      { field: 'vision.copy', label: 'ビジョンのコピー', text: d.vision.copy, sizes: mid ? [38, 30] : [60, 48, 38], bold: true, color: t.onMain, heading: true, maxLines: mid ? 3 : 2, placeholder: 'ビジョンのコピー' },
      { field: 'vision.body', label: 'ビジョンの説明', text: d.vision.body, sizes: [13], color: mix(t.onMain, t.main, 0.86), gap: 9 },
    ],
  )
  if (mid) {
    const x = M + leftW - 26 - midW
    p.ops.push({ k: 'line', x1: x - 22, y1: lowerY + 24, x2: x - 22, y2: lowerY + lowerH - 24, stroke: mix(t.onMain, t.main, 0.35), sw: 0.75 })
    drawMidterm(p, d, { x, y: lowerY + 17, w: midW, h: lowerH - 38 }, t.onMain, mix(t.onMain, t.main, 0.86))
  }

  // 問い
  const gx = M + leftW + gutter / 2
  const ask = (field: 'value' | 'mission' | 'vision', box: Box, align: Align, valign: 'top' | 'middle' = 'middle') =>
    p.stack(box, [{ field: `questions.${field}`, label: `「${{ value: 'バリュー', mission: 'ミッション', vision: 'ビジョン' }[field]}」への問い`, text: d.questions[field], sizes: [12.5], bold: true, color: t.question, heading: true, lead: 1.45, maxLines: 3 }], align, valign)
  const side = (field: 'value' | 'vision', cy: number, dir: 'right' | 'left') => {
    ask(field, { x: gx - gutter / 2 + 8, y: cy - 70, w: gutter - 16, h: 55 }, 'middle')
    p.triangle(gx, cy + 6, dir, 30, t.accent)
  }
  side('value', top + upperH / 2, 'right')
  side('vision', lowerY + lowerH / 2, 'left')
  const my = top + upperH + vGap / 2
  p.triangle(rightX + 40, my, 'down', 30, t.accent)
  ask('mission', { x: rightX + 66, y: my - 27, w: rightW - 80, h: 55 }, 'start')
}

function drawPlainHeader(p: Page, d: VisionMapData) {
  if (d.logo) p.logo(d, M, 49, 260, 32)
  else drawCompany(p, d, { x: M, y: 32, w: 700, h: 34 }, INK)
  p.label('ビジョンマップ', PAGE_W - M, 43, 11, SUB, 'end')
}

function drawCompany(p: Page, d: VisionMapData, box: Box, color: string) {
  p.stack(box, [{ field: 'company', label: '会社名', text: d.company, sizes: [20, 16], bold: true, color, lead: 1.4, maxLines: 1, placeholder: '会社名またはロゴ' }], 'start', 'middle')
}

function drawMidterm(p: Page, d: VisionMapData, box: Box, color: string, sub: string, align: Align = 'start') {
  p.stack(box, [
    { field: 'midterm.when', label: '中期ビジョンの時期', text: d.midterm.when.trim() || '中期ビジョン', sizes: [16], bold: true, color, lead: 1.4, maxLines: 1 },
    { field: 'midterm.text', label: '中期ビジョン', text: d.midterm.text, sizes: [12.5], color: sub, gap: 5 },
  ], align)
}

function drawValueRows(p: Page, d: VisionMapData, t: Theme, box: Box) {
  const vals = visible(d.values, p.o, 3)
  if (!vals.length) return
  const s =
    vals.length <= 3 ? { title: 21, body: 13, titleLines: 2 }
    : vals.length === 4 ? { title: 18, body: 11.5, titleLines: 2 }
    : { title: 14.5, body: 9.5, titleLines: 1 }
  const h = box.h / vals.length
  vals.forEach((it, n) => {
    const y = box.y + n * h
    if (n) p.ops.push({ k: 'line', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: t.hair, sw: 0.75 })
    p.stack({ x: box.x, y: y + 4, w: box.w, h: h - 8 }, itemParts('values', it, s), 'start', 'middle')
  })
}

// ── 型 B：3列で並べる ──────────────────────────────

function layoutB(p: Page, d: VisionMapData, t: Theme) {
  const head = { x: M, y: 28, w: PAGE_W - M * 2, h: 50 }
  p.rect(head, t.main, 6)
  if (d.logo) {
    // ロゴは白い地に置く（濃い色の帯の上では、色つきのロゴが読めないことがある）
    const k = Math.min(230 / d.logo.width, 26 / d.logo.height)
    p.rect({ x: head.x + 9, y: head.y + 7, w: d.logo.width * k + 24, h: 36 }, '#ffffff', 3)
    p.logo(d, head.x + 21, head.y + 25, 230, 26)
  } else drawCompany(p, d, { x: head.x + 22, y: head.y + 8, w: 700, h: 34 }, t.onMain)
  p.label('ビジョンマップ', head.x + head.w - 22, head.y + 19.5, 11, t.onMain, 'end')

  const top = 92
  const bottom = PAGE_H - M
  const gap = 14
  const lowerH = 232
  const upperH = bottom - top - lowerH - gap
  const w = (PAGE_W - M * 2 - gap * 2) / 3
  const colX = (n: number) => M + n * (w + gap)
  const inner = (n: number) => ({ x: colX(n) + 24, w: w - 48 })

  const column = (n: number, title: string, question: 'value' | 'mission' | 'vision') => {
    p.rect({ x: colX(n), y: top, w, h: upperH }, t.tint, 6)
    p.label(title, colX(n) + w / 2, top + 20, 17, INK, 'middle')
    p.stack(
      { x: inner(n).x, y: top + 42, w: inner(n).w, h: 20 },
      [{ field: `questions.${question}`, label: `「${title}」への問い`, text: d.questions[question], sizes: [11], bold: true, color: t.question, lead: 1.5, maxLines: 1 }],
      'middle',
    )
  }
  const body0 = top + 78
  const bodyH = upperH - 78 - 22

  const mid = d.midterm.text.trim() !== ''
  const midH = 96
  // どちらかに説明文があれば、もう片方のコピーも上にそろえる（並んだときに高さがずれて見えるため）
  const anyBody = d.mission.body.trim() !== '' || d.vision.body.trim() !== ''
  const copyOf = (n: number, key: 'mission' | 'vision', label: string, h: number) => {
    const has = d[key].body.trim() !== ''
    const box = { x: inner(n).x, y: body0, w: inner(n).w, h: anyBody ? Math.min(132, h * 0.5) : h }
    const part: Part = { field: `${key}.copy`, label: `${label}のコピー`, text: d[key].copy, sizes: [34, 26], bold: true, color: INK, heading: true, maxLines: 3, placeholder: `${label}のコピー` }
    return { has, box, part, h }
  }
  const visionH = bodyH - (mid ? midH + 14 : 0)
  // 並んで見えるので、ミッションとビジョンのコピーは同じ大きさにする
  const copies = { mission: copyOf(0, 'mission', 'ミッション', bodyH), vision: copyOf(1, 'vision', 'ビジョン', visionH) }
  const copySize = Math.min(...Object.values(copies).map((c) => p.sizeFor(c.part, c.box)))
  const words = (n: number, key: 'mission' | 'vision', label: string) => {
    const { has, box, part, h } = copies[key]
    const copyH = box.h
    p.stack(box, [{ ...part, sizes: [copySize] }], 'middle', 'middle')
    if (has) {
      const y = body0 + copyH + 14
      p.stack({ x: inner(n).x, y, w: inner(n).w, h: h - copyH - 14 }, [{ field: `${key}.body`, label: `${label}の説明`, text: d[key].body, sizes: [13.5], color: SUB, lead: 1.75 }])
    }
  }

  column(0, 'ミッション', 'mission')
  words(0, 'mission', 'ミッション')

  column(1, 'ビジョン', 'vision')
  words(1, 'vision', 'ビジョン')
  if (mid) {
    const box = { x: inner(1).x, y: top + upperH - 22 - midH, w: inner(1).w, h: midH }
    p.rect(box, '#ffffff', 4)
    drawMidterm(p, d, { x: box.x + 14, y: box.y + 9, w: box.w - 28, h: box.h - 18 }, INK, SUB)
  }

  column(2, 'バリュー', 'value')
  const formula = formulaOf(d)
  drawValueRows(p, d, t, { x: inner(2).x, y: body0 - 6, w: inner(2).w, h: bodyH + 6 - (formula ? FORMULA_H + 12 : 0) })
  if (formula) drawFormula(p, d, t, { x: inner(2).x, y: top + upperH - 22 - FORMULA_H, w: inner(2).w, h: FORMULA_H })

  // 行動指針
  const ly = top + upperH + gap
  const lw = PAGE_W - M * 2
  p.rect({ x: M, y: ly, w: lw, h: lowerH }, t.tint, 6)
  const acts = visible(d.actions, p.o, 5)
  const n = acts.length
  const cols = n <= 4 ? Math.max(n, 1) : n <= 6 ? 3 : 4
  const rows = Math.max(1, Math.ceil(n / cols))
  const s =
    rows === 1 ? { title: 19, body: 13, titleLines: 3 }
    : rows === 2 ? { title: 16, body: 11.5, titleLines: 2 }
    : { title: 13.5, body: 9.5, titleLines: 1 }
  p.label('行動指針', M + 22, ly + 15, 16, INK)
  const g = 8
  const area = { x: M + 16, y: ly + 40, w: lw - 32, h: lowerH - 40 - 14 }
  const cw = (area.w - g * (cols - 1)) / cols
  const ch = (area.h - g * (rows - 1)) / rows
  acts.forEach((it, i) => {
    drawActionCell(p, t, { x: area.x + (i % cols) * (cw + g), y: area.y + Math.floor(i / cols) * (ch + g), w: cw, h: ch }, it, s, rows === 3 ? 7 : 11)
  })
}

// ── 型 C：中心へ向かう ──────────────────────────────

function layoutC(p: Page, d: VisionMapData, t: Theme) {
  const cx = PAGE_W / 2
  const cy = PAGE_H / 2
  const [r1, r2, r3, r4] = [118, 197, 287, 396]
  p.ops.push({ k: 'circle', cx, cy, r: r4, fill: t.tint, stroke: t.hair, sw: 0.75 })
  p.ops.push({ k: 'circle', cx, cy, r: r3, fill: t.tint2, stroke: t.hair, sw: 0.75 })
  p.ops.push({ k: 'circle', cx, cy, r: r2, fill: '#ffffff', stroke: t.hair, sw: 0.75 })
  p.ops.push({ k: 'circle', cx, cy, r: r1, fill: t.main })

  // 輪の名前（上）と、内側へ向かう矢印
  const ring = (name: string, outer: number, inner: number, question: 'value' | 'mission' | 'vision') => {
    const top = cy - outer
    p.label(name, cx, top + 14, 15, INK, 'middle')
    p.stack(
      { x: cx - 62, y: top + 32, w: 124, h: 32 },
      [{ field: `questions.${question}`, label: '輪の間の問い', text: d.questions[question], sizes: [10], bold: true, color: t.question, heading: true, lead: 1.4, maxLines: 2 }],
      'middle',
    )
    p.triangle(cx, cy - inner - 8, 'down', 17, t.accent)
  }
  ring('行動指針', r4, r3, 'value')
  ring('バリュー', r3, r2, 'mission')
  ring('ミッション', r2, r1, 'vision')

  // 輪の中の言葉。真上は名前の場所なので空ける
  const around = (kind: 'actions' | 'values', list: (VisionMapItem & { i: number })[], outer: number, inner: number, sizes: number[], start: number) => {
    const radius = (outer + inner) / 2
    const h = 64
    const name = kind === 'actions' ? '行動指針' : 'バリュー'
    const span = 360 - start * 2
    const cells = list.map((it, n) => {
      const deg = list.length === 1 ? 180 : start + (span * n) / (list.length - 1)
      const a = (deg * Math.PI) / 180
      const dy = -radius * Math.cos(a)
      // その高さで輪が横に何pt あるかを測り、幅と中心を決める（真下に近いところは輪がつながっている）
      const far = Math.sqrt(outer ** 2 - dy ** 2)
      const near = Math.abs(dy) < inner ? Math.sqrt(inner ** 2 - dy ** 2) : 0
      const w = Math.min(136, Math.max(84, (far - near) * 0.84))
      const x = cx + (near ? (Math.sign(Math.sin(a)) * (far + near)) / 2 : radius * Math.sin(a))
      const box = { x: x - w / 2, y: cy + dy - h / 2, w, h }
      const part: Part = { field: `${kind}.${it.i}.title`, label: `${name} ${it.i + 1} の題名`, text: it.title, sizes, bold: true, color: INK, heading: true, lead: 1.35, maxLines: 3, placeholder: `${name} ${it.i + 1}` }
      return { box, part }
    })
    // 同じ輪の言葉は、同じ大きさにそろえる
    const size = Math.min(...cells.map((c) => p.sizeFor(c.part, c.box)))
    cells.forEach((c) => p.stack(c.box, [{ ...c.part, sizes: [size] }], 'middle', 'middle'))
  }
  const acts = visible(d.actions, p.o, 5).filter((a) => a.title.trim() || p.o.placeholders)
  const vals = visible(d.values, p.o, 3).filter((v) => v.title.trim() || p.o.placeholders)
  const na = acts.length
  around('actions', acts, r4, r3, na <= 8 ? [15.5, 14] : [13.5, 12.5], na <= 3 ? 90 : na <= 5 ? 60 : na <= 8 ? 45 : 32)
  const nv = vals.length
  around('values', vals, r3, r2, nv <= 4 ? [17, 14.5] : [15, 13.5], nv <= 3 ? 90 : nv === 4 ? 65 : 50)

  // ミッションは中心の円のすぐ下
  p.stack(
    { x: cx - 88, y: cy + r1 + 6, w: 176, h: 54 },
    [{ field: 'mission.copy', label: 'ミッションのコピー', text: d.mission.copy, sizes: [18, 15], bold: true, color: INK, heading: true, lead: 1.35, maxLines: 2, placeholder: 'ミッションのコピー' }],
    'middle', 'middle',
  )
  // ビジョン（中心）
  p.label('ビジョン', cx, cy - 84, 13, t.onMain, 'middle')
  p.stack(
    { x: cx - 92, y: cy - 60, w: 184, h: 126 },
    [{ field: 'vision.copy', label: 'ビジョンのコピー', text: d.vision.copy, sizes: [27, 21], bold: true, color: t.onMain, heading: true, maxLines: 4, placeholder: 'ビジョンのコピー' }],
    'middle', 'middle',
  )

  // 四隅
  const cw = 218
  const right = PAGE_W - M - cw
  if (d.logo) p.logo(d, M, 49, 210, 34)
  else drawCompany(p, d, { x: M, y: 32, w: 330, h: 34 }, INK)
  const note = (key: 'mission' | 'vision', title: string, x: number, y: number, h: number) => {
    if (!d[key].body.trim()) return
    p.label(title, x, y, 13, INK)
    p.stack({ x, y: y + 19, w: cw, h: h - 19 }, [{ field: `${key}.body`, label: `${title}の説明`, text: d[key].body, sizes: [11], color: SUB, lead: 1.65 }])
  }
  note('mission', 'ミッション', M, 84, 130)
  note('vision', 'ビジョン', right, 34, 180)
  if (formulaOf(d)) drawFormula(p, d, t, { x: M, y: PAGE_H - M - FORMULA_H, w: cw, h: FORMULA_H })
  if (d.midterm.text.trim()) drawMidterm(p, d, { x: right, y: PAGE_H - M - 124, w: cw, h: 110 }, INK, SUB)
}

// ── 型 D：未来への道のり ─────────────────────────────

type Pt = [number, number]

/** 道の中心線（3次ベジェを2本つなぐ）。左下の「いま」から、右上の「ビジョン」まで */
const ROAD: [Pt, Pt, Pt, Pt][] = [
  [[-30, 592], [180, 578], [330, 474], [560, 452]],
  [[560, 452], [700, 438], [820, 312], [1085, 288]],
]

/** 道の上の点。t は 0（手前）〜 2（終点）。向きに直角な単位ベクトルも返す */
function roadAt(t: number): { p: Pt; n: Pt } {
  const seg = Math.min(ROAD.length - 1, Math.floor(t))
  const [a, b, c, d] = ROAD[seg]
  const u = t - seg
  const v = 1 - u
  const at = (i: 0 | 1) => v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i]
  const slope = (i: 0 | 1) => 3 * v * v * (b[i] - a[i]) + 6 * v * u * (c[i] - b[i]) + 3 * u * u * (d[i] - c[i])
  const [dx, dy] = [slope(0), slope(1)]
  const len = Math.hypot(dx, dy)
  return { p: [at(0), at(1)], n: [-dy / len, dx / len] }
}

const polygon = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L')} Z`

/** 道の一部を帯として切り出す。遠くへ行くほど細くする */
function ribbon(from: number, to: number, near: number, far: number): string {
  const steps = Math.max(2, Math.ceil((to - from) * 40))
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps
    const { p: [x, y], n } = roadAt(t)
    const half = (near + ((far - near) * t) / 2) / 2
    left.push([x + n[0] * half, y + n[1] * half])
    right.unshift([x - n[0] * half, y - n[1] * half])
  }
  return polygon([...left, ...right])
}

function layoutD(p: Page, d: VisionMapData, t: Theme) {
  const goal = roadAt(2).p
  const mid = d.midterm.text.trim() !== '' || !!p.o.placeholders

  // 景色：遠くの丘、手前の丘
  p.ops.push({ k: 'path', d: `M0 470 C200 400 330 430 520 372 C720 312 860 330 1000 262 C1080 226 1140 224 ${PAGE_W} 206 L${PAGE_W} ${PAGE_H} L0 ${PAGE_H} Z`, fill: mix(t.main, '#ffffff', 0.05) })
  p.ops.push({ k: 'path', d: `M0 574 C190 556 330 456 560 434 C700 420 830 296 1085 272 C1130 268 1160 264 ${PAGE_W} 256 L${PAGE_W} ${PAGE_H} L0 ${PAGE_H} Z`, fill: t.tint2 })

  // 道と中央の破線
  p.ops.push({ k: 'path', d: ribbon(0, 2, 40, 9), fill: t.main })
  for (let n = 0; n < 26; n++) {
    const from = 0.03 + n * 0.075
    p.ops.push({ k: 'path', d: ribbon(from, from + 0.036, 3.2, 1), fill: t.onMain })
  }

  // 道しるべ：看板から道へ細い線を下ろし、丸で留める
  const post = (at: Pt, bottom: number, r: number, fill: string) => {
    p.ops.push({ k: 'line', x1: at[0], y1: bottom, x2: at[0], y2: at[1], stroke: t.main, sw: 1.25 })
    p.ops.push({ k: 'circle', cx: at[0], cy: at[1], r, fill, stroke: '#ffffff', sw: 3 })
  }
  /** 看板の1行目。時期を大きく、何の話かを右に小さく。時期が無ければ、何の話かだけを出す */
  const sign = (box: Box, field: string, label: string, when: string, size: number, color: string) => {
    const text = when.trim()
    if (!text && !p.o.placeholders) {
      p.label(label, box.x, box.y + (box.h - size * 0.8) / 2, size * 0.8, color)
      return
    }
    const w = measureText(label, 13, true, p.m)
    p.label(label, box.x + box.w, box.y + (box.h - 13) / 2 + 1, 13, color, 'end')
    p.stack({ ...box, w: box.w - w - 10 }, [{ field, label: `${label}の時期`, text, sizes: [size, size * 0.8], bold: true, color, lead: 1.3, maxLines: 1, placeholder: '○年後' }], 'start', 'middle')
  }

  drawPlainHeader(p, d)

  // ミッション（歩く理由）
  const ask = (field: 'value' | 'mission' | 'vision', box: Box, color = t.question) =>
    p.stack(box, [{ field: `questions.${field}`, label: `「${{ value: 'バリュー', mission: 'ミッション', vision: 'ビジョン' }[field]}」への問い`, text: d.questions[field], sizes: [12.5, 11], bold: true, color, lead: 1.4, maxLines: 1 }], 'start', 'middle')
  p.label('ミッション', M, 96, 16, INK)
  ask('mission', { x: M + 96, y: 94, w: 300, h: 20 })
  p.stack(
    { x: M, y: 124, w: 396, h: 300 },
    [
      { field: 'mission.copy', label: 'ミッションのコピー', text: d.mission.copy, sizes: [40, 34, 28], bold: true, color: INK, heading: true, maxLines: 3, placeholder: 'ミッションのコピー' },
      { field: 'mission.body', label: 'ミッションの説明', text: d.mission.body, sizes: [13], color: SUB, gap: 10 },
    ],
  )

  // いま
  const now = roadAt(0.32).p
  const nowBox = { x: M, y: 458, w: 214, h: 42 }
  post(now, nowBox.y + nowBox.h, 9, t.accent)
  p.rect(nowBox, '#ffffff', 5, t.main, 1.25)
  p.label('いま', nowBox.x + 16, nowBox.y + 11, 20, INK)
  p.label('行動指針・バリュー', nowBox.x + nowBox.w - 16, nowBox.y + 15.5, 13, INK, 'end')

  // 中期ビジョン。空なら、道しるべごと出さない
  if (mid) {
    const box = { x: 458, y: 252, w: 220, h: 134 }
    post(roadAt(1).p, box.y + box.h, 9, t.accent)
    p.rect(box, '#ffffff', 5, t.main, 1.25)
    sign({ x: box.x + 16, y: box.y + 10, w: box.w - 32, h: 28 }, 'midterm.when', '中期ビジョン', d.midterm.when, 20, INK)
    p.stack({ x: box.x + 16, y: box.y + 42, w: box.w - 32, h: box.h - 52 }, [
      { field: 'midterm.text', label: '中期ビジョン', text: d.midterm.text, sizes: [12.5], color: SUB, placeholder: '途中でどこまで進んでいたいか（任意）' },
    ])
  }

  // ビジョン（終点）
  const goalBox = { x: 706, y: 68, w: PAGE_W - M - 706, h: 184 }
  post(goal, goalBox.y + goalBox.h, 14, t.accent)
  p.rect(goalBox, t.main, 6)
  sign({ x: goalBox.x + 24, y: goalBox.y + 13, w: goalBox.w - 48, h: 32 }, 'visionWhen', 'ビジョン', d.visionWhen, 23, t.onMain)
  p.stack(
    { x: goalBox.x + 24, y: goalBox.y + 50, w: goalBox.w - 48, h: goalBox.h - 50 - 12 },
    [
      { field: 'vision.copy', label: 'ビジョンのコピー', text: d.vision.copy, sizes: [48, 40, 32, 26, 22], bold: true, color: t.onMain, heading: true, maxLines: 2, placeholder: 'ビジョンのコピー' },
      { field: 'vision.body', label: 'ビジョンの説明', text: d.vision.body, sizes: [12.5], color: mix(t.onMain, t.main, 0.86), gap: 6 },
    ],
    'start', 'middle',
  )

  // 終点の手前に、ビジョンへの問い
  ask('vision', { x: goalBox.x + 24, y: goalBox.y + goalBox.h + 7, w: 330, h: 20 })

  // 足もと：バリュー（右）
  const vx = 812
  const vals = { x: vx, y: 372, w: PAGE_W - M - vx, h: PAGE_H - M - 372 }
  p.rect(vals, '#ffffff', 6)
  p.label('バリュー', vals.x + 20, vals.y + 15, 16, INK)
  ask('value', { x: vals.x + 98, y: vals.y + 13, w: vals.w - 98 - 16, h: 20 })
  const formula = formulaOf(d)
  drawValueRows(p, d, t, { x: vals.x + 20, y: vals.y + 40, w: vals.w - 40, h: vals.h - 40 - 12 - (formula ? FORMULA_H + 10 : 0) })
  if (formula) drawFormula(p, d, t, { x: vals.x + 20, y: vals.y + vals.h - 16 - FORMULA_H, w: vals.w - 40, h: FORMULA_H })

  // 足もと：行動指針（左）。場所が限られるので題名だけにする
  const area = { x: M, y: 636, w: vx - M - 14, h: PAGE_H - M - 636 }
  p.label('行動指針', area.x, area.y - 22, 16, INK)
  const acts = visible(d.actions, p.o, 5).filter((a) => a.title.trim() || p.o.placeholders)
  const n = acts.length
  if (!n) return
  const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4
  const rows = Math.ceil(n / cols)
  const s =
    rows === 1 ? { title: 22, titleLines: 4 }
    : cols === 2 ? { title: 20, titleLines: 2 }
    : cols === 3 ? { title: 17, titleLines: 2 }
    : rows === 2 ? { title: 15, titleLines: 3 }
    : { title: 13, titleLines: 2 }
  const g = 8
  const cw = (area.w - g * (cols - 1)) / cols
  const ch = (area.h - g * (rows - 1)) / rows
  acts.forEach((it, i) => {
    const box = { x: area.x + (i % cols) * (cw + g), y: area.y + Math.floor(i / cols) * (ch + g), w: cw, h: ch }
    drawActionCell(p, t, box, { ...it, body: '' }, { ...s, body: 0 }, rows === 3 ? 7 : 11)
  })
}

export function layoutVisionMap(d: VisionMapData, m: FontMetrics, o: LayoutOptions): VisionMapPage {
  const p = new Page(m, o)
  const t = themeOf(d)
  p.rect({ x: 0, y: 0, w: PAGE_W, h: PAGE_H }, '#ffffff')
  if (d.layout === 'B') layoutB(p, d, t)
  else if (d.layout === 'C') layoutC(p, d, t)
  else if (d.layout === 'D') layoutD(p, d, t)
  else layoutA(p, d, t)
  drawFooter(p)
  return { ops: p.ops, overflows: p.overflows, marks: p.marks, missingChars: [...p.missing] }
}
