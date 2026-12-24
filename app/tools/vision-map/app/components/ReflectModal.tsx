'use client'

// ブランド方針への反映。項目を選び、何が変わるかを見てから書き込む。
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, TriangleAlert, Unplug } from 'lucide-react'
import { sendGAEvent } from '@next/third-parties/google'
import { toast } from 'sonner'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { handlePlanRequired } from '@/lib/billing/plan-required-toast'
import { CONNECT_KEYS, buildConnectPlan, overwrites, type ConnectKey, type ConnectPlan, type ElementRow } from '@/lib/tools/vision-map-connect'
import type { VisionMapData } from '@/lib/vision-map/types'

const LABELS: Record<ConnectKey, string> = { vision: 'ビジョン', mission: 'ミッション', values: 'バリュー', actions: '行動指針' }

/** 書き込むものがあるか */
function changes(plan: ConnectPlan, key: ConnectKey): boolean {
  if (key === 'mission' || key === 'vision') return !!plan[key] && plan[key].before !== plan[key].after
  return !!plan[key] && plan[key].insert.length + plan[key].update.length > 0
}

export function ReflectModal({ map, rows, open, onOpenChange, onReflected }: {
  map: VisionMapData
  rows: ElementRow[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onReflected: (rows: ElementRow[], done: boolean) => void
}) {
  const plan = useMemo(() => buildConnectPlan(map, rows), [map, rows])
  const [off, setOff] = useState<ConnectKey[]>([])
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const available = CONNECT_KEYS.filter((k) => changes(plan, k))
  const keys = available.filter((k) => !off.includes(k))
  const rewriting = overwrites(plan, keys)
  const renamed = keys.includes('actions')
    ? (plan.actions?.update ?? []).filter((u) => u.oldTitle && u.oldTitle !== u.title)
    : []

  const save = async (confirm: ConnectKey[]) => {
    setSaving(true)
    try {
      const res = await fetch('/api/tools/vision-map/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // ロゴは反映に使わないので送らない（本文が重くなるため）
        body: JSON.stringify({ map: { ...map, logo: null }, keys, confirm }),
      })
      const data = await res.json()
      if (res.status === 409) {
        // 画面を開いたあとに、登録内容がほかの人に変えられていた。見比べる内容を最新にして、もう一度見てもらう
        onReflected(data.rows, false)
        toast.warning('登録内容が変わっていました。もう一度ご確認ください')
        return
      }
      if (!res.ok) {
        if (!handlePlanRequired(res, data)) toast.error(data.error || '反映に失敗しました')
        return
      }
      sendGAEvent('event', 'vision_map_reflect', { items: keys.join(',') })
      toast.success('ブランド方針に反映しました')
      onReflected(data.rows, true)
      onOpenChange(false)
    } catch {
      toast.error('反映中にエラーが発生しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Unplug className="h-5 w-5" />ブランド方針に反映する</DialogTitle>
            <DialogDescription>選んだ項目だけを書き込みます。いま登録されているバリューや行動指針が消えることはありません。</DialogDescription>
          </DialogHeader>

          {available.length === 0 && (
            <p className="rounded-lg border border-border p-4 text-sm">登録内容は、ビジョンマップの言葉と同じです。反映するものはありません。</p>
          )}
          <div className="space-y-3">
            {available.map((key) => {
              const checked = keys.includes(key)
              return (
                <div key={key} className={`rounded-lg border p-4 ${checked ? 'border-ds-app-accent bg-blue-50/40' : 'border-border bg-background'}`}>
                  <button
                    type="button" role="checkbox" aria-checked={checked}
                    onClick={() => setOff((v) => (checked ? [...v, key] : v.filter((k) => k !== key)))}
                    className="-my-2 flex min-h-11 w-full items-center gap-2 text-left"
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${checked ? 'border-ds-app-accent bg-ds-app-accent text-white' : 'border-gray-300 bg-white'}`}>
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="text-sm font-bold">{LABELS[key]}</span>
                  </button>
                  <div className="mt-2 pl-7 text-sm leading-relaxed"><Preview plan={plan} name={key} /></div>
                </div>
              )
            })}
          </div>

          {renamed.length > 0 && (
            <div className="flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
              <TriangleAlert size={18} className="mt-0.5 shrink-0" />
              <p>行動指針の題名が{renamed.length}件変わります。Good Action は題名で分類しているので、前の題名で投稿されたものは、新しい題名の集計に入りません。</p>
            </div>
          )}

          <Button
            className="h-12 w-full rounded-full text-base font-bold"
            disabled={!keys.length || saving}
            onClick={() => (rewriting.length ? setConfirming(true) : void save([]))}
          >
            {saving ? '反映しています...' : '選んだ項目を反映する'}
          </Button>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>登録済みの内容を書き換えます</AlertDialogTitle>
            <AlertDialogDescription>
              {rewriting.map((k) => LABELS[k]).join('・')}の登録内容が、ビジョンマップの言葉に変わります。元に戻すには、
              <Link href="/admin/brand/guidelines" className="underline">ブランド方針の画面</Link>で直します。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>やめる</AlertDialogCancel>
            <AlertDialogAction onClick={() => void save(rewriting)}>書き換える</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function Preview({ plan, name }: { plan: ConnectPlan; name: ConnectKey }) {
  if (name === 'mission' || name === 'vision') {
    const p = plan[name]
    if (!p) return null
    return (
      <>
        {p.before && <p className="mb-2 whitespace-pre-line text-gray-500"><span className="font-bold">いまの登録：</span>{p.before}</p>}
        <p className="whitespace-pre-line"><span className="font-bold">反映後：</span>{p.after}</p>
      </>
    )
  }
  const p = plan[name]
  if (!p) return null
  return (
    <>
      <ul className="space-y-1">
        {p.update.map((u) => (
          <li key={u.id}>
            <span className="mr-2 font-bold text-amber-800">書き換え</span>
            {u.oldTitle && u.oldTitle !== u.title ? `「${u.oldTitle}」を「${u.title}」に` : u.title}
            {(!u.oldTitle || u.oldTitle === u.title) && <span className="text-gray-500">（説明だけ変わります）</span>}
          </li>
        ))}
        {p.insert.map((v, i) => <li key={i}><span className="mr-2 font-bold text-ds-app-accent">追加</span>{v.title}</li>)}
      </ul>
      {p.untouched.length > 0 && <p className="mt-2 text-gray-500">そのまま残る登録：{p.untouched.join('、')}</p>}
    </>
  )
}
