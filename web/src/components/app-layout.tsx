'use client'

import { Sidebar } from "@/components/sidebar"
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, History, Upload } from 'lucide-react'
import { cn } from "@/lib/utils"

export default function AppLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const pathname = usePathname()

    const mobileNav = [
        { name: 'Home', href: '/dashboard', icon: LayoutDashboard },
        { name: 'History', href: '/history', icon: History },
        { name: 'Upload', href: '/upload', icon: Upload },
    ]

    return (
        <div className="flex min-h-screen bg-[#050508]">
            <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(120,119,198,0.1),transparent)] pointer-events-none" />

            <Sidebar />

            <main className="flex-1 relative pb-20 md:pb-0">
                {children}
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="fixed bottom-0 left-0 right-0 h-16 bg-black/60 backdrop-blur-xl border-t border-white/5 flex items-center justify-around px-6 md:hidden z-50">
                {mobileNav.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                "flex flex-col items-center gap-1 transition-colors",
                                isActive ? "text-purple-400" : "text-gray-500"
                            )}
                        >
                            <item.icon className="w-5 h-5" />
                            <span className="text-[10px] font-bold uppercase tracking-widest">{item.name}</span>
                        </Link>
                    )
                })}
            </nav>
        </div>
    )
}
