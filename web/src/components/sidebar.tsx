'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    LayoutDashboard,
    Upload,
    History,
    Search,
    BarChart2,
    LogOut,
    Sparkles,
    ChevronRight,
    Brain
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'

const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'AI Summary', href: '/summary', icon: Brain },
    { name: 'Upload', href: '/upload', icon: Upload },
    { name: 'History', href: '/history', icon: History },
    { name: 'Compare', href: '/compare', icon: BarChart2 },
    { name: 'Search', href: '/search', icon: Search },
]

export function Sidebar() {
    const pathname = usePathname()

    return (
        <aside className="w-64 border-r border-white/5 bg-black/20 backdrop-blur-2xl flex flex-col p-6 h-screen sticky top-0 overflow-y-auto hidden md:flex">
            <div className="flex items-center gap-3 mb-12 px-2">
                <div className="w-10 h-10 bg-purple-600/20 rounded-xl flex items-center justify-center border border-purple-500/30">
                    <Sparkles className="w-6 h-6 text-purple-400" />
                </div>
                <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">
                    Expense Intel
                </span>
            </div>

            <nav className="flex-1 space-y-1">
                {navItems.map((item) => {
                    const isActive = pathname === item.href
                    return (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={cn(
                                "group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 relative",
                                isActive
                                    ? "text-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.15)]"
                                    : "text-gray-400 hover:text-white hover:bg-white/5"
                            )}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="active-nav"
                                    className="absolute inset-0 bg-purple-600/10 border border-purple-500/20 rounded-xl"
                                    initial={false}
                                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                />
                            )}
                            <item.icon className={cn("w-5 h-5 relative z-10 transition-colors", isActive ? "text-purple-400" : "group-hover:text-white")} />
                            <span className="font-medium relative z-10">{item.name}</span>
                            {isActive && <ChevronRight className="w-4 h-4 ml-auto relative z-10" />}
                        </Link>
                    )
                })}
            </nav>

            <div className="pt-6 border-t border-white/5 mt-auto">
                <button className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-500 hover:text-red-400 transition-all w-full group">
                    <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    <span className="font-medium">Logout</span>
                </button>
            </div>
        </aside>
    )
}
