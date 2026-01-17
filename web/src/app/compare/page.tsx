'use client'

import { useState } from 'react'
import useSWR from 'swr'
import axios from 'axios'
import AppLayout from '@/components/app-layout'
import {
    BarChart2,
    ArrowRightLeft,
    TrendingUp,
    TrendingDown,
    AlertCircle,
    Loader2,
    Calendar,
    Sparkles,
    ArrowRight
} from 'lucide-react'
import { motion } from 'framer-motion'
import { cn, formatCurrency } from '@/lib/utils'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

interface MonthDetails {
    total_spend: number;
    avg_per_day: number;
    items_count: number;
    receipts_count: number;
    fees: { sacosa: number, taxa: number };
}

interface CompareResult {
    comparison: { spend_diff: number, spend_pct: number };
    [key: string]: MonthDetails | { spend_diff: number, spend_pct: number };
}

const fetcher = <T = unknown>(url: string): Promise<T> => axios.get(url).then(res => res.data)

export default function ComparePage() {
    const [monthA, setMonthA] = useState(() => {
        const d = new Date()
        d.setMonth(d.getMonth() - 1)
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    })
    const [monthB, setMonthB] = useState(() => {
        const d = new Date()
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    })

    const { data, isLoading, error } = useSWR<CompareResult>(
        `/api/proxy/analytics/compare?month_a=${monthA}&month_b=${monthB}`,
        fetcher
    )

    const comparisonData = data?.comparison
    const detailsA = data?.[monthA] as MonthDetails | undefined
    const detailsB = data?.[monthB] as MonthDetails | undefined

    return (
        <AppLayout>
            <div className="p-10 space-y-12 max-w-7xl mx-auto">
                <header className="flex justify-between items-center">
                    <div>
                        <h2 className="text-purple-400 text-sm font-bold uppercase tracking-[0.2em] mb-1">Advanced Analytics</h2>
                        <h1 className="text-4xl font-extrabold tracking-tight text-white">Compare Months</h1>
                    </div>

                    <div className="flex items-center gap-4 bg-white/5 p-3 rounded-2xl border border-white/10 backdrop-blur-xl shadow-2xl">
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] text-gray-500 uppercase px-2">Base Month</span>
                            <input
                                type="month"
                                value={monthA}
                                onChange={(e) => setMonthA(e.target.value)}
                                className="bg-transparent text-white border-none focus:ring-0 cursor-pointer font-bold text-sm"
                            />
                        </div>
                        <ArrowRightLeft className="w-4 h-4 text-purple-500/50 mx-2" />
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] text-gray-500 uppercase px-2">Target Month</span>
                            <input
                                type="month"
                                value={monthB}
                                onChange={(e) => setMonthB(e.target.value)}
                                className="bg-transparent text-white border-none focus:ring-0 cursor-pointer font-bold text-sm"
                            />
                        </div>
                    </div>
                </header>

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-40 gap-6">
                        <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
                        <p className="text-gray-400 animate-pulse font-medium">Analyzing differences...</p>
                    </div>
                ) : error ? (
                    <div className="glass p-10 rounded-3xl text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <p className="text-white font-bold">Failed to load comparison</p>
                        <p className="text-gray-500 text-sm">Select two months with valid upload data.</p>
                    </div>
                ) : comparisonData && detailsA && detailsB && (
                    <div className="space-y-10">
                        {/* Quick Deltas */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="glass p-6 rounded-3xl"
                            >
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-2 font-bold">Net Change</p>
                                <div className="flex items-baseline gap-2">
                                    <span className={cn("text-2xl font-black", comparisonData.spend_diff > 0 ? "text-red-400" : "text-emerald-400")}>
                                        {comparisonData.spend_diff > 0 ? '+' : ''}{comparisonData.spend_diff.toFixed(2)}
                                    </span>
                                    <span className="text-xs text-gray-600">RON</span>
                                </div>
                                <div className="mt-4 flex items-center gap-2">
                                    {comparisonData.spend_diff > 0 ? <TrendingUp className="w-4 h-4 text-red-500" /> : <TrendingDown className="w-4 h-4 text-emerald-500" />}
                                    <span className="text-xs text-gray-400">{comparisonData.spend_diff > 0 ? 'Increase' : 'Decrease'} in utility</span>
                                </div>
                            </motion.div>

                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 0.1 }}
                                className="glass p-6 rounded-3xl"
                            >
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-2 font-bold">Percentage</p>
                                <span className={cn("text-2xl font-black", comparisonData.spend_pct > 0 ? "text-red-400" : "text-emerald-400")}>
                                    {comparisonData.spend_pct > 0 ? '+' : ''}{comparisonData.spend_pct.toFixed(1)}%
                                </span>
                                <div className="mt-4 h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                    <div
                                        className={cn("h-full", comparisonData.spend_pct > 0 ? "bg-red-500" : "bg-emerald-500")}
                                        style={{ width: `${Math.min(Math.abs(comparisonData.spend_pct), 100)}%` }}
                                    />
                                </div>
                            </motion.div>

                            <div className="glass p-6 rounded-3xl">
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1 font-bold">Volume Diff</p>
                                <p className="text-2xl font-black text-white">{(detailsB.items_count - detailsA.items_count)}</p>
                                <p className="text-[10px] text-gray-500 mt-2">Unique line items change</p>
                            </div>

                            <div className="glass p-6 rounded-3xl">
                                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1 font-bold">Receipt Change</p>
                                <p className="text-2xl font-black text-white">{(detailsB.receipts_count - detailsA.receipts_count)}</p>
                                <p className="text-[10px] text-gray-500 mt-2">Shopping trips variance</p>
                            </div>
                        </div>

                        {/* Comparison Chart */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                            <div className="glass rounded-[2rem] p-8">
                                <h3 className="text-xl font-bold mb-8">What Changed?</h3>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between group">
                                        <div className="space-y-1">
                                            <p className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">Daily Routine</p>
                                            <p className="text-xs text-gray-500">Your average spend per day {detailsB.avg_per_day > detailsA.avg_per_day ? 'went up' : 'decreased'} by {formatCurrency(Math.abs(detailsB.avg_per_day - detailsA.avg_per_day))}.</p>
                                        </div>
                                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", detailsB.avg_per_day > detailsA.avg_per_day ? "bg-red-500/10" : "bg-emerald-500/10")}>
                                            {detailsB.avg_per_day > detailsA.avg_per_day ? <TrendingUp className="w-5 h-5 text-red-400" /> : <TrendingDown className="w-5 h-5 text-emerald-400" />}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between group">
                                        <div className="space-y-1">
                                            <p className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">Tax & Fees</p>
                                            <p className="text-xs text-gray-500">Extra fees (sacosa, taxe, etc) changed from {detailsA.fees.sacosa + detailsA.fees.taxa} to {detailsB.fees.sacosa + detailsB.fees.taxa} RON.</p>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                            <Sparkles className="w-5 h-5 text-purple-400" />
                                        </div>
                                    </div>

                                    <div className="pt-6 border-t border-white/5">
                                        <p className="text-xs font-bold text-gray-400 uppercase mb-4 tracking-tighter">Budget Impact</p>
                                        <div className="relative h-20 bg-white/5 rounded-2xl p-4 overflow-hidden">
                                            <div className="absolute top-0 bottom-0 left-0 bg-purple-500/20" style={{ width: `${Math.min(detailsB.total_spend / detailsA.total_spend * 50, 100)}%` }} />
                                            <div className="relative z-10 flex justify-between items-center h-full">
                                                <div>
                                                    <p className="text-[10px] text-gray-500 font-bold uppercase">{monthA}</p>
                                                    <p className="text-sm font-black">{formatCurrency(detailsA.total_spend)}</p>
                                                </div>
                                                <ArrowRight className="w-4 h-4 text-gray-600" />
                                                <div className="text-right">
                                                    <p className="text-[10px] text-gray-500 font-bold uppercase">{monthB}</p>
                                                    <p className="text-sm font-black">{formatCurrency(detailsB.total_spend)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="glass rounded-[2rem] p-8">
                                <h3 className="text-xl font-bold mb-8">Side by Side</h3>
                                <div className="h-[350px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={[
                                            { name: 'Total Spend', a: detailsA.total_spend, b: detailsB.total_spend },
                                            { name: 'Avg Day', a: detailsA.avg_per_day, b: detailsB.avg_per_day },
                                            { name: 'Unique Items', a: detailsA.items_count, b: detailsB.items_count },
                                            { name: 'Receipts', a: detailsA.receipts_count, b: detailsB.receipts_count }
                                        ]}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                            <XAxis dataKey="name" stroke="#4b5563" fontSize={10} />
                                            <YAxis stroke="#4b5563" fontSize={10} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '12px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}
                                            />
                                            <Bar dataKey="a" fill="#312e81" name={monthA} radius={[4, 4, 0, 0]} barSize={30} />
                                            <Bar dataKey="b" fill="#8b5cf6" name={monthB} radius={[4, 4, 0, 0]} barSize={30} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    )
}
