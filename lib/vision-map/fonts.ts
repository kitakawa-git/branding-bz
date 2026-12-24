// ビジョンマップで選べる書体。
//
// public/fonts にある書体のうち、太字と標準が別々のファイルになっているものだけを使う。
// NotoSansJP / NotoSerifJP は Regular と Bold が同じ可変フォントのファイルで、PDF にすると
// 太字にならない（既定の太さで描かれる）ため、近い書体に置き換える。
import { getFontDef, type BrandFontDef } from '@/lib/brand-fonts'

export type FontMetricsFile = { regular: number[]; bold: number[]; coverage: string }

/** 紙面を組むのに要る、書体ごとの情報 */
export type FontMetrics = {
  /** 1文字の幅（1em = 1） */
  width: (ch: string, bold: boolean) => number
  /** その書体に入っている文字か */
  has: (ch: string) => boolean
}

const LOADERS: Record<string, () => Promise<{ default: FontMetricsFile }>> = {
  'Zen Kaku Gothic New': () => import('./metrics/ZenKakuGothicNew.json'),
  'BIZ UDPGothic': () => import('./metrics/BIZUDPGothic.json'),
  'M PLUS 1p': () => import('./metrics/MPLUS1p.json'),
  'Zen Old Mincho': () => import('./metrics/ZenOldMincho.json'),
  'Shippori Mincho': () => import('./metrics/ShipporiMincho.json'),
}

const SUBSTITUTES: Record<string, string> = {
  'Noto Sans JP': 'Zen Kaku Gothic New',
  'Noto Serif JP': 'Zen Old Mincho',
}

export const DEFAULT_MAP_FONT = 'Zen Kaku Gothic New'

export const VISION_MAP_FONTS: BrandFontDef[] = Object.keys(LOADERS).map((id) => getFontDef(id))

/** 登録済みの書体名などを、ビジョンマップで使える書体の id に直す */
export function resolveMapFont(id: string | null | undefined): string {
  if (!id) return DEFAULT_MAP_FONT
  if (id in LOADERS) return id
  return SUBSTITUTES[id] ?? DEFAULT_MAP_FONT
}

export function createMetrics(file: FontMetricsFile): FontMetrics {
  const toMap = (flat: number[]) => {
    const m = new Map<number, number>()
    for (let i = 0; i < flat.length; i += 2) m.set(flat[i], flat[i + 1] / 1000)
    return m
  }
  const regular = toMap(file.regular)
  const bold = toMap(file.bold)

  // 「前の区間の終わりからの間隔, 長さ」の繰り返しを [開始, 終わり) に戻す
  const starts: number[] = []
  const ends: number[] = []
  const nums = file.coverage.split(' ').map((s) => parseInt(s, 36))
  let pos = 0
  for (let i = 0; i < nums.length; i += 2) {
    starts.push(pos + nums[i])
    pos += nums[i] + nums[i + 1]
    ends.push(pos)
  }
  return {
    width: (ch, isBold) => (isBold ? bold : regular).get(ch.codePointAt(0) ?? 0) ?? 1,
    has: (ch) => {
      const cp = ch.codePointAt(0) ?? 0
      let lo = 0
      let hi = starts.length - 1
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        if (cp < starts[mid]) hi = mid - 1
        else if (cp >= ends[mid]) lo = mid + 1
        else return true
      }
      return false
    },
  }
}

const cache = new Map<string, Promise<FontMetrics>>()

export function loadFontMetrics(id: string): Promise<FontMetrics> {
  const key = resolveMapFont(id)
  let p = cache.get(key)
  if (!p) {
    p = LOADERS[key]().then((m) => createMetrics(m.default))
    // 読み込みに失敗したものを覚えたままにしない（通信が戻ったら読み直せるように）
    p.catch(() => cache.delete(key))
    cache.set(key, p)
  }
  return p
}
