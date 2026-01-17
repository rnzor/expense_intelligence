'use client'

import { useState, useMemo } from 'react'
import useSWR from 'swr'
import axios from 'axios'
import AppLayout from '@/components/app-layout'
import { KpiCard } from '@/components/kpi-card'
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts'
import {
    Wallet,
    ShoppingBag,
    Calendar,
    AlertCircle,
    TrendingUp,
    ArrowRight,
    Sparkles
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'
import { motion } from 'framer-motion'
import Link from 'next/link'

interface AnalyticsData {
    total_spend: number;
    avg_per_day: number;
    items_count: number;
    receipts_count: number;
    spend_by_day: { date: string, amount: number }[];
    top_products_by_spend: { name: string, total: number }[];
    fees: Record<string, number>;
    anomalies: { price_spikes: { date: string, amount: number }[] };
}

const fetcher = <T = unknown>(url: string): Promise<T> => axios.get(url).then(res => res.data)

export default function DashboardPage() {
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date()
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    })

    const { data: analytics, error, isLoading } = useSWR<AnalyticsData>(
        `/api/proxy/analytics/month?month_key=${selectedMonth}`,
        fetcher,
        { revalidateOnFocus: false }
    )

    const feesData = useMemo(() => {
        if (!analytics?.fees) return []
        return Object.entries(analytics.fees).map(([name, value]) => ({
            name: name.charAt(0).toUpperCase() + name.slice(1),
            value: value as number
        })).filter((f) => f.value > 0)
    }, [analytics])

    if (error) return (
        <AppLayout>
            <div className="flex items-center justify-center h-full">
                <div className="text-center space-y-4">
                    <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
                    <h2 className="text-2xl font-bold">Failed to load analytics</h2>
                    <p className="text-gray-400">Make sure the API server is running.</p>
                </div>
            </div>
        </AppLayout>
    )

    return (
        <AppLayout>
            <div className="p-10 space-y-10">
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <h2 className="text-purple-400 text-sm font-bold uppercase tracking-[0.2em] mb-1">Overview</h2>
                        <h1 className="text-4xl font-extrabold tracking-tight text-white">Dashboard</h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-md">
                            <button
                                onClick={() => setSelectedMonth('all')}
                                className={cn(
                                    "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                                    selectedMonth === 'all' ? "bg-purple-600 text-white shadow-lg shadow-purple-900/40" : "text-gray-400 hover:text-white"
                                )}
                            >
                                All Months
                            </button>
                            <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-xl border border-white/10">
                                <Calendar className="w-4 h-4 text-gray-400" />
                                <input
                                    type="month"
                                    value={selectedMonth === 'all' ? '' : selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    className="bg-transparent text-white border-none focus:ring-0 cursor-pointer font-medium text-sm p-0 w-32"
                                />
                            </div>
                        </div>
                        <a
                            href={`/api/proxy/reports/pdf?month_key=${selectedMonth}`}
                            download
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-bold transition-all active:scale-95 shadow-lg shadow-purple-900/20"
                        >
                            Export PDF
                        </a>
                    </div>
                </header>

                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-40 glass rounded-3xl animate-pulse" />
                        ))}
                    </div>
                ) : analytics && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <KpiCard
                                title="Total Spending"
                                value={formatCurrency(analytics.total_spend)}
                                icon={Wallet}
                                trend={{ value: 12, positive: false }}
                                delay={0.1}
                            />
                            <KpiCard
                                title="Daily Average"
                                value={formatCurrency(analytics.avg_per_day)}
                                icon={TrendingUp}
                                description="Estimated vs last month"
                                delay={0.2}
                            />
                            <KpiCard
                                title="Items Purchased"
                                value={analytics.items_count}
                                icon={ShoppingBag}
                                description={`${analytics.receipts_count} receipts processed`}
                                delay={0.3}
                            />
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                            {/* Spend by Day */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="glass rounded-3xl p-8"
                            >
                                <h3 className="text-xl font-bold mb-8 flex items-center gap-3">
                                    <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
                                        <TrendingUp className="w-4 h-4 text-blue-400" />
                                    </div>
                                    Daily Spend Trend
                                </h3>
                                <div className="h-[300px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart data={analytics.spend_by_day}>
                                            <defs>
                                                <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.1} />
                                                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                            <XAxis
                                                dataKey="date"
                                                stroke="#4b5563"
                                                fontSize={12}
                                                tickFormatter={(val: string) => val.split('-')[2]}
                                            />
                                            <YAxis stroke="#4b5563" fontSize={12} tickFormatter={(val: number) => `RON ${val}`} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                                                itemStyle={{ color: '#8b5cf6' }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="amount"
                                                stroke="#8b5cf6"
                                                strokeWidth={3}
                                                dot={{ r: 4, fill: '#8b5cf6' }}
                                                activeDot={{ r: 6, strokeWidth: 0 }}
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </motion.div>

                            {/* Top Products */}
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="glass rounded-3xl p-8"
                            >
                                <h3 className="text-xl font-bold mb-8 flex items-center gap-3">
                                    <div className="w-8 h-8 bg-amber-500/10 rounded-lg flex items-center justify-center">
                                        <BarChart2Icon className="w-4 h-4 text-amber-400" />
                                    </div>
                                    Top Products by Spend
                                </h3>
                                <div className="h-[300px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={analytics.top_products_by_spend} layout="vertical">
                                            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                                            <XAxis type="number" hide />
                                            <YAxis
                                                type="category"
                                                dataKey="name"
                                                stroke="#9ca3af"
                                                fontSize={10}
                                                width={120}
                                                tickFormatter={(val: string) => val.length > 20 ? `${val.substring(0, 20)}...` : val}
                                            />
                                            <Tooltip
                                                cursor={{ fill: '#ffffff05' }}
                                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px' }}
                                            />
                                            <Bar dataKey="total" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20}>
                                                {analytics.top_products_by_spend.map((_item, index: number) => (
                                                    <Cell key={`cell-${index}`} fillOpacity={1 - (index * 0.08)} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </motion.div>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
                            {/* Fees Breakdown */}
                            <div className="glass rounded-3xl p-8">
                                <h3 className="text-xl font-bold mb-8">Non-product Fees</h3>
                                <div className="h-[200px]">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={feesData}
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {feesData.map((_item, index: number) => (
                                                    <Cell key={`cell-${index}`} fill={['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'][index % 4]} />
                                                ))}
                                            </Pie>
                                            <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '8px' }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="grid grid-cols-2 gap-4 mt-6">
                                    {feesData.map((f, i) => (
                                        <div key={f.name} className="flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'][i % 4] }} />
                                            <span className="text-xs text-gray-400">{f.name}:</span>
                                            <span className="text-xs font-bold">{f.value.toFixed(2)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Anomalies/Spikes */}
                            <div className="glass rounded-3xl p-8 xl:col-span-2">
                                <h3 className="text-xl font-bold mb-8 flex items-center justify-between">
                                    <span>Analysis Alerts</span>
                                    <span className="text-xs font-normal text-gray-500 uppercase tracking-widest">Heuristic detection</span>
                                </h3>
                                <div className="space-y-4">
                                    {analytics.anomalies.price_spikes.length > 0 ? (
                                        analytics.anomalies.price_spikes.map((spike, i: number) => (
                                            <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-red-500/5 border border-red-500/10">
                                                <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
                                                    <AlertCircle className="w-5 h-5 text-red-400" />
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-bold text-white">Spending Spike Detected</p>
                                                    <p className="text-sm text-gray-400">On {spike.date}, you spent {formatCurrency(spike.amount)}</p>
                                                </div>
                                                <Link href={`/search?date=${spike.date}`} className="text-red-400 text-xs hover:underline flex items-center gap-1">
                                                    View Items <ArrowRight className="w-3 h-3" />
                                                </Link>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex flex-col items-center justify-center py-10 opacity-40">
                                            <div className="w-12 h-12 rounded-full border border-dashed border-gray-500 flex items-center justify-center mb-4">
                                                <Sparkles className="w-6 h-6 text-gray-400" />
                                            </div>
                                            <p className="text-sm">No significant spending anomalies detected.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </AppLayout>
    )
}

function BarChart2Icon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M3 3v18h18" />
            <path d="M7 16v-4" />
            <path d="M11 16V9" />
            <path d="M15 16V5" />
            <path d="M19 16V12" />
        </svg>
    )
}
