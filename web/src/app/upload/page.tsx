'use client'

import { useState } from 'react'
import useSWR, { mutate } from 'swr'
import axios from 'axios'
import Link from 'next/link'
import AppLayout from '@/components/app-layout'
import {
    Upload as UploadIcon,
    FileText,
    History,
    CheckCircle2,
    AlertCircle,
    Loader2,
    ChevronRight,
    Sparkles,
    Calendar
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn, formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'

const fetcher = (url: string) => axios.get(url).then(res => res.data)

interface UploadResponse {
    months_detected: string[];
    rows_per_month: Record<string, number>;
    upload_ids: number[];
}

interface UploadRecord {
    id: number;
    filename: string;
    month_key: string;
    uploaded_at: string;
    row_count: number;
    status: string;
}

export default function UploadPage() {
    const [dragActive, setDragActive] = useState(false)
    const [file, setFile] = useState<File | null>(null)
    const [month, setMonth] = useState(() => {
        const now = new Date()
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    })
    const [uploading, setUploading] = useState(false)
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error' | 'duplicate'>('idle')
    const [uploadResult, setUploadResult] = useState<UploadResponse | null>(null)
    const [errorMessage, setErrorMessage] = useState<string>('')

    const { data: uploads, isLoading: loadingHistory } = useSWR('/api/proxy/uploads', fetcher)

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === "dragenter" || e.type === "dragover") setDragActive(true)
        else if (e.type === "dragleave") setDragActive(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0])
        }
    }

    const handleUpload = async () => {
        if (!file || !month) return
        setUploading(true)
        setUploadStatus('idle')
        setUploadResult(null)
        setErrorMessage('')

        const formData = new FormData()
        formData.append('file', file)
        formData.append('month_key', month)

        try {
            const res = await axios.post('/api/proxy/uploads', formData)
            setUploadResult(res.data)
            setUploadStatus('success')
            setFile(null)
            mutate('/api/proxy/uploads')
        } catch (err: unknown) {
            if (axios.isAxiosError(err)) {
                const detail = err.response?.data?.detail
                if (err.response?.status === 409) {
                    setUploadStatus('duplicate')
                } else {
                    setUploadStatus('error')
                    setErrorMessage(detail || "An error occurred during ingestion. Check file format.")
                }
            } else {
                setUploadStatus('error')
                setErrorMessage("An unexpected error occurred.")
            }
        } finally {
            setUploading(false)
        }
    }

    return (
        <AppLayout>
            <div className="p-10 space-y-12 max-w-7xl mx-auto">
                <header>
                    <h2 className="text-purple-400 text-sm font-bold uppercase tracking-[0.2em] mb-1">Data Ingestion</h2>
                    <h1 className="text-4xl font-extrabold tracking-tight text-white">Upload Receipts</h1>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Upload Zone */}
                    <section className="lg:col-span-2 space-y-8">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="glass rounded-[2rem] p-10 relative overflow-hidden"
                        >
                            <div className="absolute -top-20 -right-20 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                <div className="space-y-6">
                                    <div>
                                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                                            <Calendar className="w-5 h-5 text-purple-400" />
                                            Target Month
                                        </h3>
                                        <p className="text-sm text-gray-400 mb-4">Choose the billing cycle for this batch of receipts.</p>
                                        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-3 focus-within:ring-2 focus-within:ring-purple-500/50 transition-all">
                                            <input
                                                type="month"
                                                value={month}
                                                onChange={(e) => setMonth(e.target.value)}
                                                className="bg-transparent text-white border-none focus:ring-0 w-full font-medium"
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-white/5">
                                        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                                            <Sparkles className="w-5 h-5 text-purple-400" />
                                            Processing Rules
                                        </h3>
                                        <ul className="text-xs text-gray-500 space-y-2">
                                            <li>• Robust decimal normalization (dot/comma)</li>
                                            <li>• Automatic duplicate detection via checksum</li>
                                            <li>• Product name and unit normalization</li>
                                        </ul>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-6">
                                    <div
                                        className={cn(
                                            "flex-1 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center p-8 transition-all duration-300 relative group cursor-pointer",
                                            dragActive ? "border-purple-500 bg-purple-500/10 scale-[1.02]" : "border-white/10 hover:border-white/20 hover:bg-white/[0.02]"
                                        )}
                                        onDragEnter={handleDrag}
                                        onDragLeave={handleDrag}
                                        onDragOver={handleDrag}
                                        onDrop={handleDrop}
                                        onClick={() => !file && document.getElementById('file-upload')?.click()}
                                    >
                                        <input
                                            type="file"
                                            id="file-upload"
                                            accept=".csv"
                                            className="hidden"
                                            onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
                                        />

                                        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 border border-white/10 group-hover:scale-110 transition-transform duration-500">
                                            <UploadIcon className="w-8 h-8 text-purple-400" />
                                        </div>

                                        <AnimatePresence mode="wait">
                                            {file ? (
                                                <motion.div
                                                    key="selected"
                                                    initial={{ opacity: 0, scale: 0.9 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    className="text-center"
                                                >
                                                    <p className="text-white font-bold mb-1 truncate max-w-[200px]">{file.name}</p>
                                                    <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setFile(null); }}
                                                        className="mt-4 text-[10px] font-bold text-red-400 uppercase tracking-widest hover:text-red-300"
                                                    >
                                                        Remove file
                                                    </button>
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    key="empty"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    className="text-center"
                                                >
                                                    <p className="text-white font-bold mb-1">Select Receipt File</p>
                                                    <p className="text-xs text-gray-500">Drag or click to browse (CSV)</p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <button
                                        onClick={handleUpload}
                                        disabled={!file || !month || uploading}
                                        className={cn(
                                            "w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 shadow-xl active:scale-95",
                                            file && month && !uploading
                                                ? "bg-purple-600 hover:bg-purple-500 text-white shadow-purple-900/40"
                                                : "bg-white/5 text-gray-500 cursor-not-allowed border border-white/5"
                                        )}
                                    >
                                        {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                                        {uploading ? 'Processing Data...' : 'Ingest Monthly Batch'}
                                    </button>
                                </div>
                            </div>

                            {/* Status Message */}
                            <AnimatePresence>
                                {uploadStatus !== 'idle' && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className={cn(
                                            "mt-8 p-6 rounded-[1.5rem] border flex flex-col gap-4",
                                            uploadStatus === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                                                uploadStatus === 'duplicate' ? "bg-amber-500/10 border-amber-500/20 text-amber-400" :
                                                    "bg-red-500/10 border-red-500/20 text-red-400"
                                        )}
                                    >
                                        <div className="flex items-center gap-3">
                                            {uploadStatus === 'success' ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
                                            <span className="text-base font-bold">
                                                {uploadStatus === 'success' && "Ingestion Complete"}
                                                {uploadStatus === 'duplicate' && "Duplicate Detected"}
                                                {uploadStatus === 'error' && "Ingestion Failed"}
                                            </span>
                                            <button
                                                onClick={() => setUploadStatus('idle')}
                                                className="ml-auto text-xs opacity-50 hover:opacity-100 font-bold uppercase"
                                            >
                                                Dismiss
                                            </button>
                                        </div>

                                        {uploadStatus === 'success' && uploadResult && (
                                            <div className="space-y-4 pt-2">
                                                <p className="text-sm opacity-80">We detected data spanning {uploadResult.months_detected.length} months:</p>
                                                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                    {uploadResult.months_detected.map((m: string) => (
                                                        <div key={m} className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/10 flex flex-col">
                                                            <span className="text-[10px] font-bold uppercase opacity-60">Month</span>
                                                            <span className="font-bold">{m}</span>
                                                            <span className="text-[10px] font-medium opacity-80">{uploadResult.rows_per_month[m]} items</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {(uploadStatus === 'error' || uploadStatus === 'duplicate') && (
                                            <p className="text-sm font-medium">
                                                {uploadStatus === 'duplicate' ? "This exact file has already been uploaded." : errorMessage}
                                            </p>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </section>

                    {/* History List */}
                    <section className="space-y-6">
                        <h3 className="text-lg font-bold flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <History className="w-5 h-5 text-gray-400" />
                                Latest Sessions
                            </div>
                            <Link href="/history" className="text-xs text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1 group">
                                View all <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                            </Link>
                        </h3>

                        <div className="space-y-4">
                            {loadingHistory ? (
                                [1, 2, 3].map(i => <div key={i} className="h-20 glass rounded-2xl animate-pulse" />)
                            ) : uploads?.length > 0 ? (
                                uploads.map((up: UploadRecord) => (
                                    <motion.div
                                        key={up.id}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="glass p-4 rounded-2xl flex items-center gap-4 hover:bg-white/[0.05] transition-all group"
                                    >
                                        <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 group-hover:border-purple-500/30">
                                            <FileText className="w-5 h-5 text-gray-500 group-hover:text-purple-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-sm truncate">{up.filename}</p>
                                            <p className="text-[10px] text-gray-500 uppercase tracking-widest">{format(new Date(up.uploaded_at), 'MMM dd, HH:mm')}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs font-bold text-white mb-0.5">{up.month_key}</p>
                                            <p className="text-[10px] text-purple-400">{up.row_count} lines</p>
                                        </div>
                                    </motion.div>
                                ))
                            ) : (
                                <div className="glass p-10 rounded-2xl border-dashed opacity-50 flex flex-col items-center justify-center">
                                    <Sparkles className="w-8 h-8 text-gray-600 mb-2" />
                                    <p className="text-xs italic">No prior sessions found</p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    )
}
