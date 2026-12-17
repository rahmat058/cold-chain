import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Poppins } from 'next/font/google'
import { Providers } from './providers'
import '../index.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'ColdChain Pro — Cold-Chain Logistics Platform',
  description:
    'B2B cold-chain cargo capacity and emergency re-allocation platform for temperature-sensitive shipments.',
  icons: { icon: '/brand/coldchain-mark.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
