'use client'

import { useState } from 'react'
import useSWR, { mutate } from 'swr'
import axios from 'axios'
import AppLayout from '@/components/app-layout'
import {
    Sparkles,
    RefreshCw,
    Calendar,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ChevronDown,
    ChevronUp,
    Brain,
    ListChecks,
    Target
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn, formatCurrency } from '@/lib/utils'

const fetcher = (url: string) => axios.get(url).then(res => res.data)

export default function SummaryPage() {
    const [selectedMonth, setSelectedMonth] = useState(() => {
        const now = new Date()
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    })
    const [isRegenerating, setIsRegenerating] = useState(false)
    const [showRawStats, setShowRawStats] = useState(false)

    const { data, error, isLoading } = useSWR(
        `/api/proxy/ai/summary?month_key=${selectedMonth}`,
        fetcher,
        { revalidateOnFocus: false }
    )

    const handleRegenerate = async () => {
        setIsRegenerating(true)
        try {
            await axios.get(`/api/proxy/ai/summary?month_key=${selectedMonth}&force=true`)
            mutate(`/api/proxy/ai/summary?month_key=${selectedMonth}`)
        } catch (err) {
            console.error(err)
        } finally {
            setIsRegenerating(false)
        }
    }

    // Parse summary text into sections (Paragraph, Bullets, Actions)
    const parseSummary = (text: string) => {
        if (!text) return { paragraph: '', bullets: [], actions: [] }

        const lines = text.split('\n').filter(l => l.trim().length > 0)
        let paragraph = ''
        const bullets: string[] = []
        const actions: string[] = []

        let section: 'p' | 'b' | 'a' = 'p'

        for (const line of lines) {
            if (line.match(/^\d\./) || line.toLowerCase().includes('insight') || line.toLowerCase().includes('puncte')) {
                section = 'b'
                continue
            }
            if (line.match(/^\d\./) || line.toLowerCase().includes('acțiuni') || line.toLowerCase().includes('recomandări')) {
                // Simple heuristic to switch sections
                if (bullets.length >= 6) section = 'a'
                else if (section === 'p') section = 'b'
                continue
            }

            const cleanLine = line.replace(/^[-*•\d.]\s*/, '').trim()

            if (section === 'p') paragraph += (paragraph ? ' ' : '') + cleanLine
            else if (section === 'b') bullets.push(cleanLine)
            else if (section === 'a') actions.push(cleanLine)
        }

        // Default formatting if parsing logic fails to find sections
        if (bullets.length === 0 && actions.length === 0) {
            return { paragraph: text, bullets: [], actions: [] }
        }

        return { paragraph, bullets: bullets.slice(0, 6), actions: actions.slice(0, 3) }
    }

    const { paragraph, bullets, actions } = parseSummary(data?.summary as string)

    return (
        <AppLayout>
            <div className="p-10 space-y-12 max-w-5xl mx-auto">
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <h2 className="text-purple-400 text-sm font-bold uppercase tracking-[0.2em] mb-1">AI Analyst</h2>
                        <h1 className="text-4xl font-extrabold tracking-tight text-white flex items-center gap-3">
                            Monthly Summary
                            <Sparkles className="w-8 h-8 text-purple-400" />
                        </h1>
                    </div>

                    <div className="flex items-center gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-md">
                        <Calendar className="w-5 h-5 text-gray-400 ml-2" />
                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(e.target.value)}
                            className="bg-transparent text-white border-none focus:ring-0 cursor-pointer font-medium"
                        />
                    </div>
                </header>

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-40 gap-6">
                        <Loader2 className="w-12 h-12 text-purple-600 animate-spin" />
                        <p className="text-gray-400 animate-pulse font-medium">Consulting AI financial expert...</p>
                    </div>
                ) : error ? (
                    <div className="glass p-10 rounded-3xl text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <p className="text-white font-bold">Failed to load AI summary</p>
                        <p className="text-gray-500 text-sm">Make sure you have uploaded data for this month and API keys are configured.</p>
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-8"
                    >
                        {/* The Summary Card */}
                        <div className="glass rounded-[2.5rem] p-10 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-10 opacity-[0.03] pointer-events-none">
                                <Brain className="w-64 h-64 text-white" />
                            </div>

                            <div className="relative z-10 space-y-10">
                                <div className="space-y-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[10px] uppercase font-bold tracking-widest">
                                        Executive Overview
                                    </div>
                                    <p className="text-xl md:text-2xl font-medium leading-relaxed text-gray-200">
                                        {paragraph}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                    <div className="space-y-6">
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                                            <ListChecks className="w-4 h-4 text-purple-400" />
                                            Insights Concrete
                                        </h3>
                                        <ul className="space-y-4">
                                            {bullets.map((b, i) => (
                                                <motion.li
                                                    key={i}
                                                    initial={{ opacity: 0, x: -10 }}
                                                    animate={{ opacity: 1, x: 0 }}
                                                    transition={{ delay: i * 0.1 }}
                                                    className="flex gap-3 text-sm text-gray-400"
                                                >
                                                    <span className="text-purple-500 font-bold shrink-0">{i + 1}.</span>
                                                    {b}
                                                </motion.li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="space-y-6">
                                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
                                            <Target className="w-4 h-4 text-emerald-400" />
                                            Acțiuni Recomandate
                                        </h3>
                                        <div className="space-y-3">
                                            {actions.map((a, i) => (
                                                <motion.div
                                                    key={i}
                                                    initial={{ opacity: 0, scale: 0.95 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    transition={{ delay: 0.6 + (i * 0.1) }}
                                                    className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 text-emerald-400/90 text-sm font-medium leading-snug"
                                                >
                                                    {a}
                                                </motion.div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">
                                        AI Model Signature: Optimized for Romanian Market • RON Currency
                                    </p>
                                    <button
                                        onClick={handleRegenerate}
                                        disabled={isRegenerating}
                                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-bold transition-all active:scale-95 disabled:opacity-50"
                                    >
                                        {isRegenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                        Regenerate Analysis
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Raw Stats Toggle */}
                        <div className="glass rounded-3xl overflow-hidden border-white/5">
                            <button
                                onClick={() => setShowRawStats(!showRawStats)}
                                className="w-full p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <Brain className="w-5 h-5 text-gray-500" />
                                    <span className="text-sm font-bold text-gray-400 uppercase tracking-widest font-bold">Analysis Data Source</span>
                                </div>
                                {showRawStats ? <ChevronUp className="w-5 h-5 text-gray-600" /> : <ChevronDown className="w-5 h-5 text-gray-600" />}
                            </button>

                            <AnimatePresence>
                                {showRawStats && (
                                    <motion.div
                                        initial={{ height: 0 }}
                                        animate={{ height: 'auto' }}
                                        exit={{ height: 0 }}
                                        className="bg-black/40 border-t border-white/5"
                                    >
                                        <div className="p-8">
                                            <pre className="text-[10px] text-purple-400 font-mono overflow-x-auto">
                                                {JSON.stringify(data.stats, null, 2)}
                                            </pre>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                )}
            </div>
        </AppLayout>
    )
}
