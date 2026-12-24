'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, LogIn, LogOut } from 'lucide-react'

interface VisionMapHeaderProps {
  onSignOut?: () => void
  showSignOut?: boolean
  /** 未ログインのとき（このツールは登録なしで使えるので、本体の画面でもログアウト中がある） */
  showSignIn?: boolean
}

export function VisionMapHeader({ onSignOut, showSignOut = false, showSignIn = false }: VisionMapHeaderProps) {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link href="/tools/vision-map" className="flex items-center no-underline hover:opacity-80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="branding.bz" style={{ height: '22px', width: 'auto', position: 'relative', top: '-2px' }} />
          <span className="ml-2 text-sm font-normal text-gray-500">ビジョンマップ</span>
        </Link>

        {showSignIn && (
          <Button variant="ghost" size="sm" asChild className="text-gray-500 hover:text-gray-700">
            <Link href="/portal/auth?from=vision-map" className="no-underline">
              <LogIn className="mr-1.5 h-4 w-4" />
              ログイン
            </Link>
          </Button>
        )}
        {showSignOut && onSignOut && (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild className="text-gray-500 hover:text-gray-700">
              <Link href="/portal" className="no-underline">
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">ポータルへ戻る</span>
                <span className="sm:hidden">ポータル</span>
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={onSignOut} className="text-gray-500 hover:text-gray-700">
              <LogOut className="mr-1.5 h-4 w-4" />
              ログアウト
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
