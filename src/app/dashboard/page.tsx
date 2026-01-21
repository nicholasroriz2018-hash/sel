'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, ChevronRight, Plus, X, Loader2, MoreHorizontal } from 'lucide-react';
import { useLanguage } from '@/providers/Providers';

export default function Dashboard() {
    // Force re-render to clear stale cache
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);

    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const { t } = useLanguage();

    useEffect(() => {
        const fetchSuppliers = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            const { data } = await supabase
                .from('suppliers')
                .select('*')
                .order('created_at', { ascending: false });

            if (data) setSuppliers(data);
        };

        fetchSuppliers();

        const channel = supabase
            .channel('suppliers_changes')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'suppliers' }, (payload) => {
                setSuppliers(prev => [payload.new, ...prev]);
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, router]);

    const handleScrape = async () => {
        if (!url) return;
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token;

            const res = await fetch('/api/scrape', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ url, userId: session?.user?.id }),
            });
            await res.json();
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setUrl('');
            setShowModal(false);
        }
    };

    return (
        <div className="relative flex h-auto min-h-screen w-full flex-col bg-background-light dark:bg-background-dark overflow-x-hidden font-display">
            {/* Header - Sticky */}
            <div className="sticky top-0 z-10 flex flex-col gap-2 bg-background-light/80 dark:bg-background-dark/80 p-4 pb-2 backdrop-blur-md">
                <div className="flex h-12 items-center justify-between">
                    <div className="flex size-12 shrink-0 items-center">
                        <MoreHorizontal className="text-zinc-900 dark:text-zinc-100" size={28} />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                        <button className="flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-transparent text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                            <Search className="text-zinc-900 dark:text-zinc-100" size={28} />
                        </button>
                        <Link href="/settings" className="flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-transparent text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                            <MoreHorizontal className="text-zinc-900 dark:text-zinc-100" size={28} />
                        </Link>
                    </div>
                </div>
                <p className="text-zinc-900 dark:text-zinc-100 tracking-tight text-[34px] font-bold leading-tight">{t('dashboard.title')}</p>
            </div>

            {/* List */}
            <div className="flex flex-col pt-2 pb-24">
                {suppliers.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-64 text-center px-8 opacity-50">
                        <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t('dashboard.no_suppliers')}</p>
                    </div>
                )}

                {suppliers.map((supplier) => (
                    <Link
                        href={`/products?supplier_id=${supplier.id}`}
                        key={supplier.id}
                        className="flex items-center gap-4 bg-background-light dark:bg-background-dark px-4 min-h-[72px] py-2 justify-between border-b border-zinc-200/80 dark:border-zinc-800/80 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                        <div className="flex flex-grow items-center gap-4">
                            <div className="bg-center bg-no-repeat aspect-square bg-cover rounded-full h-14 w-14 flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold text-xl">
                                {supplier.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex flex-col justify-center flex-grow">
                                <p className="text-zinc-900 dark:text-zinc-100 text-base font-medium leading-normal line-clamp-1">
                                    {supplier.name}
                                </p>
                                <p className="text-zinc-500 dark:text-zinc-400 text-sm font-normal leading-normal line-clamp-2">
                                    {supplier.url}
                                </p>
                            </div>
                        </div>
                        <div className="shrink-0">
                            <ChevronRight className="text-zinc-400 dark:text-zinc-600" size={24} />
                        </div>
                    </Link>
                ))}
            </div>

            {/* FAB */}
            <button
                onClick={() => setShowModal(true)}
                className="fixed bottom-8 right-6 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-transform"
            >
                <Plus size={32} />
            </button>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-[#1c2c22] w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 duration-300">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-xl text-zinc-900 dark:text-white">{t('dashboard.add_supplier')}</h3>
                            <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full text-zinc-500">
                                <X size={20} />
                            </button>
                        </div>

                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">Cole o link do álbum ou categoria do Yupoo.</p>

                        <input
                            type="text"
                            placeholder="https://x.yupoo.com/..."
                            className="w-full border-none bg-background-light dark:bg-background-dark/50 p-3 rounded-xl mb-6 focus:outline-none focus:ring-2 focus:ring-primary text-zinc-900 dark:text-white"
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                            autoFocus
                        />

                        <button
                            onClick={handleScrape}
                            disabled={loading || !url}
                            className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            <Loader2 className={`animate-spin ${loading ? 'opacity-100' : 'opacity-0'}`} size={20} />
                            {loading ? t('dashboard.importing') : 'Adicionar'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
