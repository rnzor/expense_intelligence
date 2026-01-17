'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { FileText, ArrowLeft, Search, Trash2, AlertCircle } from 'lucide-react'
import axios from 'axios'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import AppLayout from '@/components/app-layout'

interface UploadRecord {
    id: number;
    filename: string;
    month_key: string;
    row_count: number;
    total_amount: number;
    uploaded_at: string;
    status: string;
}

export default function HistoryPage() {
    const [history, setHistory] = useState<UploadRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [deletingId, setDeletingId] = useState<number | null>(null)

    useEffect(() => {
        fetchHistory()
    }, [])

    const fetchHistory = async () => {
        setLoading(true)
        try {
            const res = await axios.get('/api/proxy/uploads')
            setHistory(res.data)
        } catch (err) {
            console.error('Failed to fetch history', err)
        } finally {
            setLoading(false)
        }
    }

    const deleteUpload = async (id: number) => {
        if (!confirm('Are you sure you want to delete this upload? All associated items will be permanently removed.')) return

        setDeletingId(id)
        try {
            await axios.delete(`/api/proxy/uploads/${id}`)
            setHistory(prev => prev.filter(up => up.id !== id))
        } catch (err) {
            console.error('Failed to delete upload', err)
            alert('Failed to delete upload. Please try again.')
        } finally {
            setDeletingId(null)
        }
    }

    const filteredHistory = history.filter(up =>
        up.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
        up.month_key.includes(searchQuery)
    )

    return (
        <AppLayout>
            <main className="flex-1 overflow-y-auto p-6 md:p-10 max-w-7xl mx-auto w-full">
                <header className="mb-10">
                    <Link href="/dashboard" className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-4">
                        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                    </Link>
                    <h1 className="text-4xl font-extrabold tracking-tight text-white">Upload History</h1>
                    <p className="text-gray-400 mt-2">Manage and monitor your data ingestion.</p>
                </header>

                <div className="glass rounded-3xl overflow-hidden border border-white/5">
                    <div className="p-6 border-b border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/[0.01]">
                        <div className="relative w-full sm:w-80">
                            <Search className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Search by filename or month (YYYY-MM)..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 pl-11 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500/30 transition-all placeholder:text-gray-600"
                            />
                        </div>
                        <div className="px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] font-bold text-purple-400 uppercase tracking-widest">
                            {filteredHistory.length} uploads found
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-white/[0.02] text-gray-400 text-[10px] uppercase tracking-wider font-black">
                                    <th className="px-8 py-5">File Details</th>
                                    <th className="px-8 py-5">Target Month</th>
                                    <th className="px-8 py-5 text-center">Lines</th>
                                    <th className="px-8 py-5">Value</th>
                                    <th className="px-8 py-5">Ingested</th>
                                    <th className="px-8 py-5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
                                                <span className="text-gray-500 animate-pulse font-medium">Synchronizing history...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredHistory.length > 0 ? (
                                    filteredHistory.map((up) => (
                                        <tr key={up.id} className="hover:bg-white/[0.03] transition-all group border-l-2 border-transparent hover:border-purple-500/40">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform">
                                                        <FileText className="w-5 h-5 text-gray-400 group-hover:text-purple-400 transition-colors" />
                                                    </div>
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="text-sm font-bold text-gray-200 group-hover:text-white transition-colors">{up.filename}</span>
                                                        <span className="text-[10px] text-gray-600 font-mono tracking-tighter uppercase">ID: UPL-{up.id.toString().padStart(4, '0')}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-gray-400 italic">
                                                    {up.month_key}
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-sm text-gray-400 text-center font-medium">{up.row_count}</td>
                                            <td className="px-8 py-6">
                                                <span className="text-emerald-400 font-black text-sm tracking-tight">{up.total_amount.toFixed(2)} <span className="text-[10px] opacity-70">RON</span></span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex flex-col">
                                                    <span className="text-xs text-gray-400 font-medium">{format(new Date(up.uploaded_at), 'MMM dd, yyyy')}</span>
                                                    <span className="text-[10px] text-gray-600">{format(new Date(up.uploaded_at), 'HH:mm')}</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <button
                                                    onClick={() => deleteUpload(up.id)}
                                                    disabled={deletingId === up.id}
                                                    className={cn(
                                                        "p-2.5 rounded-xl text-gray-500 hover:text-red-400 hover:bg-red-400/10 border border-transparent hover:border-red-500/20 transition-all",
                                                        deletingId === up.id && "animate-pulse"
                                                    )}
                                                    title="Permanently remove upload and its items"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={6} className="px-8 py-32 text-center text-gray-500">
                                            <div className="flex flex-col items-center gap-6 opacity-30">
                                                <div className="w-20 h-20 rounded-full border-2 border-dashed border-gray-600 flex items-center justify-center">
                                                    <AlertCircle className="w-10 h-10" />
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-lg font-bold">No Records Found</p>
                                                    <p className="text-sm max-w-xs mx-auto italic">Try adjusting your search criteria or upload a new CSV file to start tracking your expenses.</p>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </AppLayout>
    )
}

function Loader2(props: React.SVGProps<SVGSVGElement>) {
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
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
    )
}
