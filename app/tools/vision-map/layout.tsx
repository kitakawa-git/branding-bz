import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'ビジョンマップ | 理念と行動指針を1枚の図にする無料ツール',
  description: 'ミッション・ビジョン・バリュー・行動指針を貼り付けるだけで、掲示や配布に使えるA3の1枚に。3つの型を切り替えて選べます。登録なしで作れて、無料登録でPDFを保存できます。',
  openGraph: {
    title: 'ビジョンマップ | branding.bz',
    description: '理念と行動指針を、1枚の図に。登録なしで作れて、無料登録でPDFを保存できます。',
    url: 'https://branding.bz/tools/vision-map',
    // 専用の OG 画像（og_tools_vision-map.png）を用意するまでは共通の画像を使う
    images: [{ url: '/og/og_default.png', width: 1200, height: 630 }],
  },
  twitter: {
    images: ['/og/og_default.png'],
  },
  alternates: {
    canonical: '/tools/vision-map',
  },
}

export default function VisionMapToolLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
