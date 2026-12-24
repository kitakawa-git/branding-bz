// 行動指針・バリューの一覧を、まとめて貼り付けたときに1件ずつへ分ける。
import type { VisionMapItem } from './types'

/** 行頭の番号・記号（1. / ① / (1) / ・ / - / ■ / □ / ✓ など） */
const BULLET = /^\s*(?:[（(]?[0-9０-９]{1,2}[)）.．、:：]\s*|[0-9０-９]{1,2}[\s　]+|[①-⑳]\s*|[・•●○■□◆◇▪✓✔☑*\-–—]\s*)/

/** 題名と説明の区切り。「：」とタブ、前後に空白のあるダッシュだけ（文中の読点では分けない） */
const SEPARATOR = /\s*[：\t]\s*|:\s+|\s+[-–—―]\s+/

/** 2件以上に分けられたときだけ配列を返す。1件なら null（ふつうの貼り付けに任せる） */
export function parsePastedList(text: string): VisionMapItem[] | null {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  if (lines.filter((l) => l.trim()).length < 2) return null
  const numbered = lines.filter((l) => BULLET.test(l)).length >= 2
  const out: VisionMapItem[] = []
  for (const raw of lines) {
    if (!raw.trim()) continue
    // 番号つきの一覧では、番号の無い行は直前の項目の説明として扱う
    if (numbered && !BULLET.test(raw) && out.length) {
      const last = out[out.length - 1]
      last.body = last.body ? `${last.body}\n${raw.trim()}` : raw.trim()
      continue
    }
    const line = raw.replace(BULLET, '').trim()
    if (!line) continue
    const m = line.match(SEPARATOR)
    if (m && m.index) out.push({ title: line.slice(0, m.index).trim(), body: line.slice(m.index + m[0].length).trim() })
    else out.push({ title: line, body: '' })
  }
  return out.length >= 2 ? out : null
}
