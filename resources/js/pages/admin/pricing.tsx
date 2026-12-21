import { Head } from '@inertiajs/react';
import AdminLayout, { pricingTabs } from '@/components/admin-layout';
import AdminPeriods from '@/components/pricing/admin-periods';
import AdminPricelists from '@/components/pricing/admin-pricelists';
import AdminProducts from '@/components/pricing/admin-products';
import AdminServices from '@/components/pricing/admin-services';
import SectionTabs from '@/components/section-tabs';
import PageHeader from '@/components/ui/page-header';
import type { Pricelist, Product, Promotion, Service } from '@/types/pricing';

export default function AdminPricing({
    products,
    pricelists,
    periods,
    services,
    today,
    tab,
}: {
    products: Product[];
    pricelists: Pricelist[];
    periods: Promotion[];
    services: Service[];
    today: string;
    tab: string;
}) {
    return (
        <AdminLayout section="kalkulator" sub={tab}>
            <Head title="Admin - Harga" />
            <PageHeader
                title="Harga"
                description="Kelola produk, pricelist, periode promo, dan layanan tambahan."
            />
            <SectionTabs
                tabs={pricingTabs}
                current={tab}
                label="Menu pengelolaan harga"
            />
            {tab === 'produk' && <AdminProducts products={products} />}
            {tab === 'pricelist' && (
                <AdminPricelists pricelists={pricelists} products={products} />
            )}
            {tab === 'periode' && (
                <AdminPeriods
                    periods={periods}
                    pricelists={pricelists}
                    today={today}
                />
            )}
            {tab === 'layanan' && <AdminServices services={services} />}
        </AdminLayout>
    );
}
