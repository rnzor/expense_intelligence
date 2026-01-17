'use client'

import { useState, useEffect } from 'react'
import useSWR from 'swr'
import axios from 'axios'
import AppLayout from '@/components/app-layout'
import {
    Search as SearchIcon,
    ShoppingBag,
    Store,
    Calendar,
    Loader2,
    ChevronRight,
    TrendingUp,
    Filter,
    ArrowUpRight
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn, formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'

const fetcher = <T = unknown>(url: string): Promise<T> => axios.get(url).then(res => res.data)

interface SearchResultItem {
    id: number;
    nume_produs: string;
    merchant: string;
    data_bon: string;
    pret_linie: number;
}

export default function SearchPage() {
    const [query, setQuery] = useState('')
    const [debouncedQuery, setDebouncedQuery] = useState('')

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedQuery(query), 400)
        return () => clearTimeout(timer)
    }, [query])

    const { data: results, isLoading } = useSWR<SearchResultItem[]>(
        debouncedQuery.length >= 2 ? `/api/proxy/analytics/search?q=${debouncedQuery}` : null,
        fetcher
    )

    const totalFound = results?.reduce((acc: number, item: SearchResultItem) => acc + item.pret_linie, 0) || 0

    return (
        <AppLayout>
            <div className="p-10 space-y-12 max-w-7xl mx-auto">
                <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div>
                        <h2 className="text-purple-400 text-sm font-bold uppercase tracking-[0.2em] mb-1">Global Discovery</h2>
                        <h1 className="text-4xl font-extrabold tracking-tight text-white">Find Expenses</h1>
                    </div>
                </header>

                <div className="relative group max-w-3xl">
                    <div className="absolute inset-0 bg-purple-500/10 blur-2xl rounded-3xl group-focus-within:bg-purple-500/20 transition-all duration-700" />
                    <div className="relative glass p-2 rounded-[2rem] flex items-center shadow-2xl transition-all duration-300 group-focus-within:border-purple-500/40">
                        <div className="w-14 h-14 flex items-center justify-center text-gray-500 group-focus-within:text-purple-400 transition-colors">
                            <SearchIcon className="w-6 h-6" />
                        </div>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search products or merchants (e.g. 'bere' or 'mega')"
                            className="bg-transparent border-none focus:ring-0 text-xl font-medium placeholder:text-gray-600 w-full text-white"
                        />
                        {isLoading && <Loader2 className="w-6 h-6 text-purple-600 animate-spin mr-6" />}
                        <div className="hidden sm:flex items-center gap-2 mr-4 px-4 py-2 bg-white/5 rounded-xl border border-white/5 text-[10px] text-gray-400 uppercase font-bold tracking-widest">
                            <Filter className="w-3 h-3" /> Filters
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
                    {/* Results List */}
                    <div className="lg:col-span-3 space-y-4">
                        <div className="px-2 flex items-center justify-between mb-2">
                            <span className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                                {results ? `${results.length} matches found` : 'Start typing to search...'}
                            </span>
                            {results && results.length > 0 && (
                                <span className="text-xs text-purple-400 font-bold">Total matched: {formatCurrency(totalFound)}</span>
                            )}
                        </div>

                        <div className="space-y-3">
                            <AnimatePresence mode="popLayout">
                                {results?.map((item: SearchResultItem) => (
                                    <motion.div
                                        key={item.id}
                                        layout
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        className="glass p-5 rounded-2xl flex items-center gap-6 group hover:bg-white/[0.05] transition-all border-white/5"
                                    >
                                        <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center group-hover:bg-purple-500/10 transition-colors shrink-0">
                                            <ShoppingBag className="w-6 h-6 text-gray-500 group-hover:text-purple-400" />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <h4 className="font-bold text-white truncate text-base">{item.nume_produs}</h4>
                                                <ArrowUpRight className="w-3 h-3 text-white/20 group-hover:text-purple-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-gray-500">
                                                <span className="flex items-center gap-1"><Store className="w-3 h-3" /> {item.merchant}</span>
                                                <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {item.data_bon}</span>
                                            </div>
                                        </div>

                                        <div className="text-right">
                                            <p className="text-lg font-black text-white">{item.pret_linie.toFixed(2)}</p>
                                            <p className="text-[10px] text-gray-600 uppercase font-black">RON</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>

                            {results?.length === 0 && query.length >= 2 && !isLoading && (
                                <div className="glass p-20 rounded-3xl text-center">
                                    <p className="text-gray-400 font-medium">No results found for &quot;{query}&quot;</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Stats Sidebar */}
                    <div className="space-y-6">
                        <div className="glass p-6 rounded-3xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-5">
                                <TrendingUp className="w-20 h-20" />
                            </div>
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6 border-b border-white/5 pb-4">Search Insights</h4>

                            <div className="space-y-6">
                                <div>
                                    <p className="text-xs text-gray-400 mb-1">Impact of filters</p>
                                    <p className="text-3xl font-black text-white">{formatCurrency(totalFound)}</p>
                                </div>

                                <div className="pt-4 border-t border-white/5 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-gray-500">Avg Unit Price</span>
                                        <span className="text-xs font-bold text-white">
                                            {results?.length ? (totalFound / results.length).toFixed(2) : '0.00'} RON
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs text-gray-500">Latest Occurrence</span>
                                        <span className="text-xs font-bold text-white">
                                            {results?.[0]?.data_bon || 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="glass p-6 rounded-3xl bg-purple-600/5 border-purple-500/20">
                            <p className="text-sm font-bold text-purple-300 mb-2">Smart Search Tip</p>
                            <p className="text-xs text-purple-200/50 leading-relaxed">
                                You can search by product name, merchant, or even raw receipt lines to find specific items across all months.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    )
}
