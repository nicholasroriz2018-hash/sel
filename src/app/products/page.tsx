'use client';

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, ChevronRight, PlusCircle, Package, X, Loader2, ArrowLeft } from 'lucide-react';
import { useLanguage } from '@/providers/Providers';

export default function ProductsPage() {
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [products, setProducts] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const searchParams = useSearchParams();
    const supplierId = searchParams.get('supplier_id');
    const { t } = useLanguage();

    useEffect(() => {
        const fetchProducts = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            let query = supabase
                .from('products')
                .select('*, suppliers(name)')
                .order('created_at', { ascending: false });

            if (supplierId) {
                query = query.eq('supplier_id', supplierId);
            }

            const { data } = await query;

            if (data) setProducts(data);
        };

        fetchProducts();

        const channel = supabase
            .channel('products_changes')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'products' }, (payload) => {
                const newProduct = payload.new;
                if (supplierId) {
                    if (newProduct.supplier_id === supplierId) {
                        setProducts(prev => [newProduct, ...prev]);
                    }
                } else {
                    setProducts(prev => [newProduct, ...prev]);
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [supabase, router, supplierId]);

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

    // Helper to proxy images
    const getProxyUrl = (url: string) => {
        if (!url) return '';
        return `/api/proxy?url=${encodeURIComponent(url)}`;
    };

    return (
        <div className="min-h-screen bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark font-sans flex justify-center">
            {/* Main Container - Responsive max-width */}
            <div className="w-full max-w-7xl px-4 md:px-8 min-h-screen bg-background-light dark:bg-background-dark relative flex flex-col overflow-x-hidden font-sans">

                {/* Header */}
                <div className="flex flex-col gap-2 bg-background-light dark:bg-background-dark py-4 sticky top-0 z-10">
                    <div className="flex h-12 items-center justify-between">
                        <div className="flex size-12 shrink-0 items-center">
                            <Link href="/dashboard" className="flex items-center justify-center hover:bg-surface-light dark:hover:bg-surface-dark rounded-full transition-colors">
                                <ArrowLeft className="text-text-primary-light dark:text-text-primary-dark" size={24} />
                            </Link>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                            <button
                                onClick={() => setShowModal(true)}
                                className="flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-transparent text-primary hover:bg-primary/10 transition-colors"
                            >
                                <PlusCircle size={32} />
                            </button>
                            <Link href="/settings" className="flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-transparent text-text-primary-light dark:text-text-primary-dark hover:bg-surface-light dark:hover:bg-white/10 transition-colors">
                                {/* Using a different icon for products page maybe? Or generic settings cog */}
                                <div className="h-8 w-8 rounded-full bg-surface-light dark:bg-surface-dark flex items-center justify-center border border-transparent dark:border-white/10">
                                    <div className="text-xs font-bold text-text-primary-light dark:text-text-primary-dark">MF</div>
                                </div>
                            </Link>
                        </div>
                    </div>
                    <h1 className="text-text-primary-light dark:text-text-primary-dark tracking-tight text-[28px] font-bold leading-tight">{t('products.title')}</h1>
                </div>

                {/* Search */}
                <div className="py-3">
                    <div className="flex w-full flex-1 items-stretch rounded-xl h-12">
                        <div className="text-text-secondary-light dark:text-text-secondary-dark flex border-none bg-surface-light dark:bg-surface-dark items-center justify-center pl-4 rounded-l-xl border-r-0">
                            <Search size={24} />
                        </div>
                        <input
                            className="flex w-full min-w-0 flex-1 resize-none overflow-hidden rounded-r-xl text-text-primary-light dark:text-text-primary-dark focus:outline-none bg-surface-light dark:bg-surface-dark h-full placeholder:text-text-secondary-light dark:placeholder:text-text-secondary-dark px-4 pl-2 text-base font-normal leading-normal"
                            placeholder={t('products.search_placeholder')}
                        />
                    </div>
                </div>

                <div className="h-2 bg-background-light dark:bg-background-dark mb-2"></div>

                {/* List / Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 pb-24">
                    {products.length === 0 && (
                        <div className="col-span-full flex flex-col items-center justify-center h-64 text-center px-8 opacity-50">
                            <Package size={64} className="mb-4 text-gray-400" />
                            <p className="text-lg font-semibold text-text-primary-light dark:text-text-primary-dark">{t('products.no_products')}</p>
                            <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">Adicione um link Yupoo para começar.</p>
                        </div>
                    )}

                    {products.map((product) => {
                        // Find first valid image logic inline
                        let validImage = null;
                        if (product.images) {
                            validImage = product.images.find((img: string) => {
                                const lower = img.toLowerCase();
                                return !lower.includes('logo') && !lower.includes('icon') && !lower.includes('website/') && !lower.includes('loader');
                            });
                        }

                        return (
                            <Link
                                href={`/products/${product.id}`}
                                key={product.id}
                                className="group flex flex-row md:flex-col items-center md:items-start p-3 md:p-0 gap-4 md:gap-0 bg-background-light dark:bg-background-dark md:bg-surface-light md:dark:bg-surface-dark rounded-xl border-b md:border border-surface-light dark:border-surface-dark hover:shadow-md transition-all overflow-hidden"
                            >
                                {/* Image Container */}
                                <div className="bg-center bg-no-repeat bg-cover flex-shrink-0 bg-surface-light dark:bg-surface-dark flex items-center justify-center overflow-hidden
                                h-16 w-16 rounded-lg md:h-auto md:w-full md:aspect-[4/3] md:rounded-b-none"
                                >
                                    {validImage ? (
                                        <img
                                            src={getProxyUrl(validImage)}
                                            alt={product.name}
                                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                            referrerPolicy="no-referrer"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <span className="text-xs text-center p-1 text-text-secondary-light">{product.name?.charAt(0)}</span>
                                    )}
                                </div>

                                {/* Text Container */}
                                <div className="flex flex-col flex-1 min-w-0 md:p-4 md:w-full">
                                    <p className="text-text-primary-light dark:text-text-primary-dark text-base font-medium leading-normal line-clamp-1 truncate marker:group-hover:text-primary transition-colors">
                                        {product.name}
                                    </p>
                                    <div className="flex justify-between items-center mt-1">
                                        <p className="text-text-secondary-light dark:text-text-secondary-dark text-sm font-normal leading-normal line-clamp-1 truncate">
                                            {product.suppliers?.name || 'Fornecedor'}
                                        </p>
                                        {/* Mobile Only Chevron */}
                                        <ChevronRight className="md:hidden text-text-secondary-light dark:text-text-secondary-dark" size={20} />

                                        {/* Desktop Only Price/Status Placeholder */}
                                        <p className="hidden md:block text-primary font-bold text-sm">
                                            Ver
                                        </p>
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>

                {/* Modal */}
                {showModal && (
                    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-200">
                        <div className="bg-white dark:bg-surface-dark w-full max-w-sm rounded-2xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 duration-300">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-xl text-text-primary-light dark:text-text-primary-dark">{t('products.add_product')}</h3>
                                <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full text-text-secondary-light">
                                    <X size={20} />
                                </button>
                            </div>

                            <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark mb-4">Cole o link do álbum ou categoria do Yupoo.</p>

                            <input
                                type="text"
                                placeholder="https://x.yupoo.com/..."
                                className="w-full border-none bg-background-light dark:bg-background-dark/50 p-3 rounded-xl mb-6 focus:outline-none focus:ring-2 focus:ring-primary text-text-primary-light dark:text-text-primary-dark"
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
                                {loading ? t('products.processing') : 'Importar'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
