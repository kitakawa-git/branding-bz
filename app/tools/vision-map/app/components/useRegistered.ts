'use client'

import { useEffect, useState } from 'react'
import type { ElementRow } from '@/lib/tools/vision-map-connect'
import type { RegisteredCompany } from '@/lib/vision-map/prefill'

export type Registered = {
  hasCompany: boolean
  isAdmin: boolean
  approved: boolean
  unbranded: boolean
  company: RegisteredCompany | null
  rows: ElementRow[]
}

/** 自社の登録内容。ログインしていないとき・読み込めないときは null（作ることはそのまま続けられる） */
export function useRegistered(userId: string | null) {
  const [state, setState] = useState<{ userId: string; data: Registered } | null>(null)
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetch('/api/tools/vision-map/connect')
      .then(async (res) => {
        if (!res.ok || cancelled) return
        const data = await res.json()
        if (!cancelled) setState({ userId, data: { company: null, rows: [], ...data } })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [userId])
  const registered = state && state.userId === userId ? state.data : null
  const setRows = (rows: ElementRow[]) => setState((s) => (s ? { ...s, data: { ...s.data, rows } } : s))
  return { registered, setRows }
}
