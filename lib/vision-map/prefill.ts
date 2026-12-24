// 登録済みのブランド方針・ロゴ・色・書体から、ビジョンマップの入力を作る。
import { splitBrandCopy } from '@/lib/brand-mvv'
import type { ElementRow } from '@/lib/tools/vision-map-connect'
import { resolveMapFont } from './fonts'
import { MAX_ACTIONS, MAX_VALUES, isHexColor, type VisionMapData, type VisionMapItem } from './types'

export type RegisteredCompany = {
  name: string
  logoUrl: string | null
  mainColor: string | null
  accentColor: string | null
  font: string | null
}

/** 登録済みの内容を重ねる。登録が無い項目は、いま入っている言葉を残す */
export function applyRegistered(
  map: VisionMapData,
  company: RegisteredCompany,
  rows: ElementRow[],
  logo: VisionMapData['logo'],
): VisionMapData {
  const of = (type: string) => rows.filter((r) => r.element_type === type)
  const items = (type: string, max: number, current: VisionMapItem[]) => {
    const list = of(type)
      .filter((r) => (r.title ?? '').trim())
      .slice(0, max)
      .map((r) => ({ id: r.id, title: (r.title ?? '').trim(), body: (r.body ?? '').trim() }))
    return list.length ? list : current
  }
  const copy = (type: 'mission' | 'vision') => {
    const text = of(type)[0]?.body
    return text?.trim() ? splitBrandCopy(text) : map[type]
  }
  return {
    ...map,
    company: company.name || map.company,
    mission: copy('mission'),
    vision: copy('vision'),
    values: items('value', MAX_VALUES, map.values),
    actions: items('action_guideline', MAX_ACTIONS, map.actions),
    mainColor: isHexColor(company.mainColor) ? company.mainColor : map.mainColor,
    accentColor: isHexColor(company.accentColor) ? company.accentColor : map.accentColor,
    font: company.font ? resolveMapFont(company.font) : map.font,
    logo: logo ?? map.logo,
  }
}
