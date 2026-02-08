import { NavBar } from '@/components/nav-bar'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen">
      <NavBar />
      <main>{children}</main>
    </div>
  )
}
