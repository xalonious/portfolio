import type { Metadata } from "next"
import { ContentNavigation } from "@/components/admin/ContentNavigation"

export const metadata: Metadata = {
  title: "Portfolio CMS",
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <><ContentNavigation />{children}</>
}
