// 作りかけのビジョンマップを、このブラウザに残す（サーバーには保存しない）。
//
// ログイン中に保存したものには持ち主（ユーザーID）を付ける。別の人・ログアウト中の画面には出さない。
// ログインせずに作ったものは持ち主なしで残り、登録やログインのあとに続きから使える。
import { normalizeVisionMap, type VisionMapData } from './types'

const KEY = 'vision-map-draft-v1'

export function loadVisionMapDraft(userId: string | null): VisionMapData | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const draft = JSON.parse(raw) as { ownerId?: unknown; map?: unknown }
    if (draft.ownerId && draft.ownerId !== userId) return null
    return normalizeVisionMap(draft.map)
  } catch {
    return null
  }
}

/** 保存できたか。容量が足りないときは、ロゴを外して言葉だけでも残す */
export function saveVisionMapDraft(map: VisionMapData, userId: string | null): boolean {
  const put = (m: VisionMapData) => window.localStorage.setItem(KEY, JSON.stringify({ ownerId: userId, map: m }))
  try {
    put(map)
    return true
  } catch {
    try {
      put({ ...map, logo: null })
    } catch {
      // プライベートブラウズなど、保存できない環境。画面の中ではそのまま使える
    }
    return false
  }
}

export function clearVisionMapDraft(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
