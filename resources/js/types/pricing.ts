export type Product = {
    id: number;
    code: string;
    name: string;
    capacity: number;
    dimensions: string;
    cash_only: boolean;
    area_service_type: string | null;
};

export const moneyFields = [
    ['booking_fee', 'Booking fee'],
    ['cash_normal_price', 'Harga normal tunai'],
    ['cash_promo_price', 'Harga promo tunai 14 hari'],
    ['cash_early_price', 'Harga promo tunai 7 hari'],
    ['installment_normal_price', 'Harga normal cicilan'],
    ['installment_promo_price', 'Harga promo cicilan'],
    ['down_payment', 'DP termasuk booking fee'],
    ['monthly_installment', 'Angsuran per bulan (12×)'],
    ['area_service_price', 'Biaya area per kavling'],
] as const;

export const priceFields = [
    ...moneyFields,
    ['discount_rate', 'Diskon utama (%)'],
    ['early_discount_rate', 'Tambahan diskon 7 hari (%)'],
] as const;

export type PriceField = (typeof priceFields)[number][0];
export type PriceAmounts = Record<PriceField, number | null>;
export type PriceRow = PriceAmounts & { product_id: number };
export type PriceItem = PriceRow & { id: number; pricelist_id: number };
export type CatalogItem = PriceAmounts & { product: Product };
export type Pricelist = {
    id: number;
    name: string;
    periods_count: number;
    items: PriceItem[];
};
export type Promotion = {
    id: number;
    name: string;
    pricelist_id: number;
    starts_at: string;
    ends_at: string;
};
export type Service = {
    id: number;
    code: string;
    name: string;
    price: number;
    kind: 'funeral' | 'other';
};
export type Catalog = {
    period: {
        name: string;
        starts_at: string;
        ends_at: string;
        expired: boolean;
    } | null;
    items: CatalogItem[];
    services: Service[];
};
