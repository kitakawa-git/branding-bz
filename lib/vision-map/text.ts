// 日本語の折り返しと、「あと○字削る」の計算。
// 画面（SVG）と PDF のどちらも、ここで決めた行をそのまま1行ずつ描く。描画側に折り返しを任せない。
import { segmentJa } from '@/components/lp/JaWrap'
import type { FontMetrics } from './fonts'

/** 行頭に来てはいけない文字 */
const NO_START = /[、。，．,.！？!?」』）)】〕］\]｝}〉》・：；:;ー〜～ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ々゛゜％%…”’]/
/** 行末に来てはいけない文字 */
const NO_END = /[「『（(【〔［[｛{〈《“‘]/
/** 途中で切らない欧文・数字 */
const WORD = /[A-Za-z0-9À-ɏ'’&@#$%+\-_/.,:]/

export function measureText(text: string, size: number, bold: boolean, m: FontMetrics): number {
  let w = 0
  for (const ch of text) w += m.width(ch, bold)
  return w * size
}

/** 改行してよい最小のかたまりに分ける */
function clusters(text: string): string[] {
  const out: string[] = []
  let prev = ''
  for (const ch of text) {
    const last = out.length - 1
    const join =
      last >= 0 &&
      prev !== ' ' && prev !== '　' &&
      (NO_START.test(ch) || NO_END.test(prev) || (WORD.test(ch) && WORD.test(prev)))
    if (join) out[last] += ch
    else out.push(ch)
    prev = ch
  }
  return out
}

function greedy(units: string[], maxWidth: number, width: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  const push = () => {
    lines.push(line.trimEnd())
    line = ''
  }
  for (const u of units) {
    if (line && width((line + u).trimEnd()) > maxWidth) push()
    if (!line) {
      const head = u.trimStart()
      if (width(head) <= maxWidth) {
        line = head
        continue
      }
      // 1つのかたまりが1行に入らない（長い英単語や URL）。文字で切るしかない
      for (const ch of head) {
        if (line && width(line + ch) > maxWidth) push()
        line += ch
      }
      continue
    }
    line += u
  }
  if (line.trim()) push()
  return lines
}

/** 本文用。最後の行が1〜2文字だけになるときは、行数を変えずに少し狭く折って避ける */
function wrapBody(par: string, maxWidth: number, size: number, width: (s: string) => number): string[] {
  const units = clusters(par)
  const base = greedy(units, maxWidth, width)
  const lonely = (l: string[]) => l.length > 1 && Array.from(l[l.length - 1]).length <= 2
  if (!lonely(base)) return base
  for (let k = 1; k <= 3; k++) {
    const next = greedy(units, maxWidth - k * size, width)
    if (next.length === base.length && !lonely(next)) return next
  }
  return base
}

type HeadingLines = { lines: string[]; /** 文節の途中で切った */ split: boolean }

/**
 * 見出し用。折る位置の組み合わせを比べて、いちばん読みやすいものを選ぶ。
 * 句読点の後 ＞ 文節の切れ目 ＞ 文節の途中、の順に優先し、行の長さがそろうほうを取る。
 */
function wrapHeading(par: string, maxWidth: number, maxLines: number, width: (s: string) => number): HeadingLines {
  if (width(par) <= maxWidth) return { lines: [par], split: false }
  const units: { t: string; cost: number }[] = []
  for (const seg of segmentJa(par)) {
    clusters(seg).forEach((c, i) => {
      const prev = units[units.length - 1]?.t ?? ''
      units.push({ t: c, cost: i > 0 ? 6 : /[、。，．！？!?\s]$/.test(prev) ? 0 : 1 })
    })
  }
  const rough = greedy(units.map((u) => u.t), maxWidth, width)
  // 長い英単語が1行に入らない・行数が足りないときは、詰めて折る（どのみち「あふれ」になる）
  if (units.some((u) => width(u.t.trim()) > maxWidth) || rough.length > maxLines) return { lines: rough, split: true }

  const n = units.length
  const most = Math.min(maxLines, rough.length + 1)
  type Best = { cost: number; from: number; split: boolean }
  // best[k][i] = 先頭から i 個目までを k 行に収めたときの最小の減点
  const best: (Best | null)[][] = Array.from({ length: most + 1 }, () => Array<Best | null>(n + 1).fill(null))
  best[0][0] = { cost: 0, from: 0, split: false }
  for (let k = 1; k <= most; k++) {
    for (let i = 1; i <= n; i++) {
      let line = ''
      for (let j = i - 1; j >= 0; j--) {
        line = units[j].t + line
        const w = width(line.trim())
        if (w > maxWidth) break
        const prev = best[k - 1][j]
        if (!prev) continue
        const cost = prev.cost + (j > 0 ? units[j].cost : 0) + (1 - w / maxWidth) ** 2 * 1.6
        const cur = best[k][i]
        if (!cur || cost < cur.cost) best[k][i] = { cost, from: j, split: prev.split || (j > 0 && units[j].cost === 6) }
      }
    }
  }
  let k = 0
  for (let c = 1; c <= most; c++) {
    const b = best[c][n]
    // 行を1つ増やすのは、はっきり読みやすくなるときだけ
    if (b && (!k || b.cost + 0.8 * (c - k) < best[k][n]!.cost)) k = c
  }
  const split = best[k][n]!.split
  const lines: string[] = []
  for (let i = n; k > 0; k--) {
    const { from } = best[k][i]!
    lines.unshift(units.slice(from, i).map((u) => u.t).join('').trim())
    i = from
  }
  return { lines, split }
}

export type WrapOptions = {
  size: number
  bold: boolean
  maxWidth: number
  /** 見出しとして折る（文節の切れ目・行の長さをそろえる） */
  heading?: boolean
  /** 見出しの折り方を選ぶときの目安。ここで切り捨てはしない */
  maxLines?: number
}

export type Wrapped = { lines: string[]; split: boolean }

export function wrapDetailed(text: string, o: WrapOptions, m: FontMetrics): Wrapped {
  const width = (s: string) => measureText(s, o.size, o.bold, m)
  const src = text.trim()
  if (!src) return { lines: [], split: false }
  const pars = src.split('\n')
  let split = false
  // 改行で分けた段落ごとに、使ってよい行数を割り当てる（ほかの段落に最低1行ずつ残す）
  const lines = pars.flatMap((par) => {
    const t = par.trim()
    if (!t) return ['']
    if (!o.heading) return wrapBody(t, o.maxWidth, o.size, width)
    const h = wrapHeading(t, o.maxWidth, Math.max(1, (o.maxLines ?? Infinity) - (pars.length - 1)), width)
    split ||= h.split
    return h.lines
  })
  return { lines, split }
}

export const wrapText = (text: string, o: WrapOptions, m: FontMetrics): string[] => wrapDetailed(text, o, m).lines

/** maxLines に収めるには、末尾から何文字削ればよいか。収まっていれば 0 */
export function charsOver(text: string, maxLines: number, o: WrapOptions, m: FontMetrics): number {
  const chars = Array.from(text.trim())
  const fits = (n: number) => wrapText(chars.slice(0, n).join(''), { ...o, maxLines }, m).length <= maxLines
  if (fits(chars.length)) return 0
  let lo = 0
  let hi = chars.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (fits(mid)) lo = mid
    else hi = mid - 1
  }
  return chars.length - lo
}
