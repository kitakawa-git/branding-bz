'use client'

import { useEffect, useMemo, useState } from 'react'
import { getFontDef } from '@/lib/brand-fonts'
import { loadFontMetrics, resolveMapFont, type FontMetrics } from '@/lib/vision-map/fonts'
import { layoutVisionMap, type VisionMapPage } from '@/lib/vision-map/layout'
import type { VisionMapData } from '@/lib/vision-map/types'

const loadedCss = new Set<string>()

/** プレビュー用の Web フォント。選んだ書体だけ読み込む */
function loadFontCss(family: string) {
  if (loadedCss.has(family)) return
  loadedCss.add(family)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`
  document.head.appendChild(link)
}

/** 選んだ書体の文字幅を読み込む。読み込み中は、直前の書体のまま */
export function useMapFont(id: string): { metrics: FontMetrics | null; fontFamily: string } {
  const font = resolveMapFont(id)
  const [loaded, setLoaded] = useState<{ font: string; metrics: FontMetrics } | null>(null)
  useEffect(() => {
    let cancelled = false
    loadFontCss(getFontDef(font).googleFontsFamily)
    loadFontMetrics(font)
      .then((metrics) => {
        if (!cancelled) setLoaded({ font, metrics })
      })
      .catch((err) => console.error('[VisionMap] 書体の読み込みに失敗:', err))
    return () => {
      cancelled = true
    }
  }, [font])
  return { metrics: loaded?.metrics ?? null, fontFamily: getFontDef(loaded?.font ?? font).cssFamily }
}

export function useVisionMapPage(
  map: VisionMapData,
  metrics: FontMetrics | null,
  { branded, placeholders }: { branded: boolean; placeholders: boolean },
): VisionMapPage | null {
  return useMemo(
    () => (metrics ? layoutVisionMap(map, metrics, { branded, placeholders }) : null),
    [map, metrics, branded, placeholders],
  )
}
