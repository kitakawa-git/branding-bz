// ロゴを、紙面に置ける PNG（data URL）に直す。ブラウザ専用。
// SVG・JPG・WebP もここで PNG にそろえるので、PDF を作るサーバーは画像の形式を気にしなくてよい。
import { MAX_LOGO_CHARS, type VisionMapData } from './types'

type Logo = NonNullable<VisionMapData['logo']>

export async function logoFromBlob(blob: Blob): Promise<Logo | null> {
  const url = URL.createObjectURL(blob)
  try {
    const img = new window.Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('画像を読み込めません'))
      img.src = url
    })
    // width/height の無い SVG は naturalWidth が 0 になるブラウザがある
    const w = img.naturalWidth || 600
    const h = img.naturalHeight || 200
    // 紙面でのロゴは 100pt 前後。印刷に足りる大きさまで縮め、それでも重ければさらに縮める
    for (const longest of [1200, 800, 500, 300]) {
      const ratio = blob.type === 'image/svg+xml' ? longest / Math.max(w, h) : Math.min(1, longest / Math.max(w, h))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(w * ratio))
      canvas.height = Math.max(1, Math.round(h * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const src = canvas.toDataURL('image/png')
      if (src.startsWith('data:image/png') && src.length <= MAX_LOGO_CHARS) {
        return { src, width: canvas.width, height: canvas.height }
      }
    }
    return null
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** 登録済みのロゴを読み込む。読めないときは null（ロゴなしで続ける） */
export async function logoFromUrl(url: string): Promise<Logo | null> {
  try {
    const res = await fetch(url)
    return res.ok ? await logoFromBlob(await res.blob()) : null
  } catch {
    return null
  }
}
