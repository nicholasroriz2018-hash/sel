'use client';

// Client Component to handle UI and data fetching
import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useLanguage } from '@/providers/Providers';

export default function ProductDetailClient({ id }: { id: string }) {
    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [visibleImagesCount, setVisibleImagesCount] = useState(12); // Pagination: Start with 12
    const supabase = createClient();
    const router = useRouter();

    const { t } = useLanguage();

    useEffect(() => {
        const fetchProduct = async () => {
            // Auth check
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            const { data, error } = await supabase
                .from('products')
                .select('*, suppliers(name)')
                .eq('id', id)
                .single();

            if (data) {
                setProduct(data);
            }
            setLoading(false);
        };

        fetchProduct();
    }, [id, supabase, router]); // Keep dependencies stable

    // Enhanced proxy helper with filtering
    const getProxyUrl = (url: string) => {
        if (!url) return '';
        return `/api/proxy?url=${encodeURIComponent(url)}`;
    };

    const isValidImage = (url: string) => {
        if (!url) return false;
        const lower = url.toLowerCase();
        // Filter out known Yupoo assets/logos
        return !lower.includes('logo') && !lower.includes('icon') && !lower.includes('website/') && !lower.includes('loader');
    };

    // Use "Carregando..." to match server-side logic (if any) and Portuguese context
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark">
                {t('common.loading')}
            </div>
        );
    }

    if (!product) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background-light dark:bg-background-dark text-text-primary-light dark:text-text-primary-dark">
                {t('product_detail.not_found')}
            </div>
        );
    }

    return (
        <div className="font-display relative flex h-auto min-h-screen w-full flex-col bg-background-light dark:bg-background-dark overflow-x-hidden">

            {/* Header */}
            <header className="flex items-center px-4 md:px-8 py-3 bg-background-light/80 dark:bg-background-dark/80 backdrop-blur-lg sticky top-0 z-20 w-full border-b border-transparent md:border-surface-light md:dark:border-surface-dark">
                <div className="w-full max-w-7xl mx-auto flex items-center">
                    <button onClick={() => router.back()} className="flex items-center text-primary gap-1 hover:opacity-80 transition-opacity">
                        <ArrowLeft size={24} />
                        <span className="text-base leading-normal font-medium">{t('common.back')}</span>
                    </button>
                    <h1 className="text-text-primary-light dark:text-text-primary-dark text-lg font-bold leading-tight flex-1 text-center pr-16 truncate md:hidden">
                        {t('product_detail.details')}
                    </h1>
                </div>
            </header>

            <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8">
                <div className="flex flex-col md:flex-row gap-8">

                    {/* Left Column: Image Gallery */}
                    {/* Mobile: Horizontal Scroll. Desktop: Grid */}
                    <div className="w-full md:w-2/3">
                        <div className="flex md:grid md:grid-cols-2 gap-3 md:gap-4 overflow-y-auto md:overflow-visible no-scrollbar pb-4 md:pb-0 h-[50vh] md:h-auto snap-x md:snap-none">
                            {product.images && product.images.length > 0 ? (
                                <>
                                    {product.images.filter(isValidImage).slice(0, visibleImagesCount).map((img: string, index: number) => (
                                        <div key={index} className="flex-none w-[85%] md:w-full h-full md:h-auto snap-center">
                                            <img
                                                src={getProxyUrl(img)}
                                                className="w-full h-full md:h-auto md:aspect-[4/3] object-cover rounded-xl shadow-sm border border-surface-light dark:border-surface-dark bg-surface-light dark:bg-surface-dark"
                                                referrerPolicy="no-referrer"
                                                alt={`Product image ${index + 1}`}
                                                loading="lazy"
                                            />
                                        </div>
                                    ))}

                                    {/* Load More Button (Desktop Only usually, or simple trigger) */}
                                    {visibleImagesCount < product.images.filter(isValidImage).length && (
                                        <div className="col-span-full flex justify-center py-4">
                                            <button
                                                onClick={() => setVisibleImagesCount(prev => prev + 12)}
                                                className="px-6 py-2 bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-full text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                                            >
                                                {t('common.load_more') || 'Carregar mais imagens'}
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="col-span-full w-full bg-surface-light dark:bg-surface-dark aspect-[4/3] rounded-xl flex items-center justify-center text-text-secondary-light">
                                    {t('product_detail.no_images')}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Details (Sticky on Desktop) */}
                    <div className="w-full md:w-1/3">
                        <div className="md:sticky md:top-24 bg-card-light dark:bg-card-dark rounded-2xl p-6 shadow-lg border border-surface-light dark:border-surface-dark">

                            <h1 className="text-2xl font-bold text-text-primary-light dark:text-text-primary-dark mb-6 leading-tight">
                                {product.name}
                            </h1>

                            <div className="space-y-4">
                                <div className="flex justify-between items-center py-3 border-b border-border-light dark:border-border-dark">
                                    <p className="text-text-secondary-light dark:text-text-secondary-dark">{t('product_detail.supplier')}</p>
                                    <p className="text-text-primary-light dark:text-text-primary-dark font-medium">
                                        {product.suppliers?.name || 'N/A'}
                                    </p>
                                </div>

                                <div className="flex justify-between items-center py-3 border-b border-border-light dark:border-border-dark">
                                    <p className="text-text-secondary-light dark:text-text-secondary-dark">{t('product_detail.estimated_price')}</p>
                                    <p className="text-primary font-bold text-lg">
                                        {product.price || t('product_detail.price_on_request')}
                                    </p>
                                </div>

                                <div className="pt-6">
                                    <a
                                        href={product.url} // Assuming original link is stored or reconstructible. If not, maybe use a search link? 
                                        // Ideally product object should have the original scraped URL. If not, we might need to adjust scraper.
                                        // For now, using '#' if not available, or just a visual cue.
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex w-full items-center justify-center gap-2 bg-primary text-white font-bold py-4 rounded-xl hover:bg-primary/90 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-md"
                                    >
                                        {t('product_detail.view_yupoo')} <ExternalLink size={20} />
                                    </a>
                                    <p className="text-xs text-center text-text-secondary-light mt-3">
                                        {t('product_detail.opens_new_tab')}
                                    </p>
                                </div>

                                {/* AI Description & Freight */}
                                {(product.ai_description || product.freight_cost) && (
                                    <div className="mt-8 pt-6 border-t border-border-light dark:border-border-dark space-y-4">
                                        {product.freight_cost && (
                                            <div className="flex justify-between items-center py-2">
                                                <p className="text-sm font-medium text-text-secondary-light dark:text-text-secondary-dark">{t('product_detail.freight_cost')}</p>
                                                <p className="text-emerald-500 font-bold dark:text-emerald-400">
                                                    {product.freight_cost}
                                                </p>
                                            </div>
                                        )}

                                        {product.ai_description && (
                                            <div className="space-y-2">
                                                <p className="text-sm font-medium text-text-secondary-light dark:text-text-secondary-dark">{t('product_detail.ai_description')}</p>
                                                <p className="text-sm text-text-primary-light dark:text-text-primary-dark leading-relaxed">
                                                    {product.ai_description}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
}
