'use client'

import { motion } from 'framer-motion'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KpiCardProps {
    title: string
    value: string | number
    icon: LucideIcon
    description?: string
    trend?: {
        value: number
        positive: boolean
    }
    delay?: number
}

export function KpiCard({ title, value, icon: Icon, description, trend, delay = 0 }: KpiCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className="glass p-6 rounded-3xl relative overflow-hidden group hover:bg-white/[0.05] transition-all duration-300"
        >
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Icon className="w-24 h-24" />
            </div>

            <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-purple-600/10 rounded-2xl flex items-center justify-center border border-purple-500/20 group-hover:scale-110 transition-transform duration-500">
                    <Icon className="w-6 h-6 text-purple-400" />
                </div>
            </div>

            <div className="space-y-1">
                <h3 className="text-sm font-medium text-gray-400 uppercase tracking-widest">{title}</h3>
                <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold tracking-tight text-white">{value}</span>
                    {trend && (
                        <span className={cn(
                            "text-xs font-bold px-2 py-0.5 rounded-full",
                            trend.positive ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
                        )}>
                            {trend.positive ? '+' : ''}{trend.value}%
                        </span>
                    )}
                </div>
                {description && <p className="text-xs text-gray-500 mt-2">{description}</p>}
            </div>
        </motion.div>
    )
}
