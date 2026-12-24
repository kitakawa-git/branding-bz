'use client'

// 手3: PDF にする。ログインしていれば保存、していなければ登録へ案内する。
import { useState } from 'react'
import Link from 'next/link'
import { Download, TriangleAlert, Unplug } from 'lucide-react'
import { sendGAEvent } from '@next/third-parties/google'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { ElementRow } from '@/lib/tools/vision-map-connect'
import type { VisionMapPage } from '@/lib/vision-map/layout'
import { missingParts, type VisionMapData } from '@/lib/vision-map/types'
import { ReflectModal } from './ReflectModal'
import type { Registered } from './useRegistered'

export function ExportStep({ map, page, loggedIn, registered, onRows, onGoWords, onLeave }: {
  map: VisionMapData
  page: VisionMapPage | null
  loggedIn: boolean
  registered: Registered | null
  onRows: (rows: ElementRow[]) => void
  onGoWords: () => void
  /** 登録・ログインの画面へ移る前に、下書きを書き出す */
  onLeave: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [askSignup, setAskSignup] = useState(false)
  const [reflectOpen, setReflectOpen] = useState(false)
  const [reflected, setReflected] = useState(false)
  const missing = missingParts(map)
  const overflows = page?.overflows ?? []
  const ready = !!page && !missing.length && !overflows.length

  const download = async () => {
    sendGAEvent('event', 'vision_map_pdf_click', { logged_in: loggedIn ? 1 : 0, layout: map.layout })
    if (!loggedIn) {
      setAskSignup(true)
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/tools/vision-map/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ map }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (res.status === 401) setAskSignup(true)
        else toast.error(data.error || 'PDFの作成に失敗しました')
        return
      }
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `ビジョンマップ${map.company.trim() ? `_${map.company.trim().replace(/[\\/:*?"<>|]/g, '')}` : ''}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      sendGAEvent('event', 'vision_map_pdf_download', { layout: map.layout })
      toast.success('PDFを保存しました')
    } catch {
      toast.error('PDFの作成中にエラーが発生しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {!ready && page && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-800">
          <p className="flex items-center gap-2 font-bold"><TriangleAlert size={18} className="shrink-0" />PDF にする前に、直すところがあります</p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {missing.map((m) => <li key={m}>{m}がまだ入っていません</li>)}
            {overflows.map((o) => <li key={o.field}>{o.label}：あと{o.over}字削ってください</li>)}
          </ul>
          <Button type="button" variant="outline" className="mt-3 h-11 bg-white" onClick={onGoWords}>言葉を直す</Button>
        </div>
      )}
      {!!page?.missingChars.length && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          「{page.missingChars.slice(0, 10).join('」「')}」は、この書体に入っていないため、PDF では正しく出ません。書体を変えるか、別の字にしてください。
        </p>
      )}

      <div className="grid gap-6 rounded-xl border bg-[hsl(0_0%_97%)] p-5 md:grid-cols-2">
        <section>
          <h2 className="text-base font-bold">PDF で保存する</h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">
            A3 横・1ページです。そのまま印刷して、掲示や配布に使えます。
            {!registered?.unbranded && 'Free プランでは、右下に小さく「branding.bz」が入ります。'}
          </p>
          <Button className="mt-4 h-12 w-full rounded-full text-base font-bold" disabled={!ready || saving} onClick={() => void download()}>
            <Download size={18} />{saving ? 'PDF を作っています...' : 'PDF を保存する'}
          </Button>
          {!loggedIn && <p className="mt-2 text-sm text-muted-foreground">保存には無料の登録が必要です。</p>}
        </section>
        <section>
          <h2 className="text-base font-bold">ブランド方針に反映する</h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">
            入れた言葉を branding.bz のブランド方針に登録すると、社員がいつでもスマートフォンで見られます。
          </p>
          <Button variant="outline" className="mt-4 h-12 w-full rounded-full text-base font-bold" disabled={!registered?.approved || !registered.isAdmin} onClick={() => setReflectOpen(true)}>
            <Unplug size={18} />反映する項目を選ぶ
          </Button>
          <ReflectNote loggedIn={loggedIn} registered={registered} />
          {reflected && (
            <p className="mt-3 flex flex-wrap gap-x-4 text-sm">
              <Link href="/portal/guidelines" className="inline-flex min-h-11 items-center font-bold text-ds-app-accent underline underline-offset-2">社員に見える画面を開く</Link>
              <Link href="/admin/members" className="inline-flex min-h-11 items-center font-bold text-ds-app-accent underline underline-offset-2">社員を招待する</Link>
            </p>
          )}
        </section>
      </div>

      {registered?.approved && (
        <ReflectModal
          map={map} rows={registered.rows} open={reflectOpen} onOpenChange={setReflectOpen}
          onReflected={(rows, done) => {
            onRows(rows)
            if (done) setReflected(true)
          }}
        />
      )}

      <Dialog open={askSignup} onOpenChange={setAskSignup}>
        <DialogContent className="max-w-md">
          <DialogHeader className="text-left">
            <DialogTitle>無料の登録で、PDF を保存できます</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              登録が済むと、すぐに保存できます。審査の完了を待つ必要はありません。作ったビジョンマップはこのブラウザに残っているので、続きから保存できます。
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-gray-600">登録には、会社のメールアドレスをお使いください（Gmail などのフリーメールは登録できません）。</p>
          <Button asChild className="h-12 rounded-full text-base font-bold">
            <Link
              href="/signup?from=vision-map"
              onClick={() => {
                onLeave()
                sendGAEvent('event', 'vision_map_signup_click', { layout: map.layout })
              }}
            >
              無料で登録する
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-12 rounded-full text-base font-bold">
            <Link href="/portal/auth?from=vision-map" onClick={onLeave}>ログインする</Link>
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ReflectNote({ loggedIn, registered }: { loggedIn: boolean; registered: Registered | null }) {
  let text = ''
  if (!loggedIn) text = '登録して、審査が終わると使えます。'
  else if (!registered) text = ''
  else if (!registered.hasCompany || !registered.approved) text = '審査が終わると使えます。PDF の保存は、いますぐできます。'
  else if (!registered.isAdmin) text = '反映できるのは、会社の管理者だけです。'
  return text ? <p className="mt-2 text-sm text-muted-foreground">{text}</p> : null
}
