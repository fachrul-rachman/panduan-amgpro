import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
    calculateEstimate,
    estimateText,
} from '../../resources/js/lib/pricing.ts';
import type { CatalogItem, Service } from '../../resources/js/types/pricing.ts';

const single: CatalogItem = {
    product: {
        id: 1,
        code: 'single',
        name: 'Single',
        capacity: 1,
        dimensions: '1,5 x 3 (4,5)',
        cash_only: false,
        area_service_type: 'Landscape',
    },
    booking_fee: 500_000,
    cash_normal_price: 10_000_000,
    cash_promo_price: 8_000_000,
    cash_early_price: 7_840_000,
    installment_normal_price: 10_800_000,
    installment_promo_price: 8_640_000,
    down_payment: 1_728_000,
    monthly_installment: 576_000,
    area_service_price: 0,
    discount_rate: 20,
    early_discount_rate: 2,
};

void test('cash estimates preserve nominal pricing and subtract the booking fee only from the balance', () => {
    const result = calculateEstimate(single, 1, 'early', false, 1);
    assert.equal(result.total, 7_840_000n);
    assert.equal(
        result.details.find((row) => row.label === 'Sisa pelunasan kavling')
            ?.amount,
        7_340_000n,
    );
    assert.equal(
        calculateEstimate(single, 2, 'cash', false, 1).total,
        16_000_000n,
    );
});

void test('installment booking fee is included in DP, optional services scale with recipients', () => {
    const funeral: Service = {
        id: 1,
        code: 'standard',
        name: 'Prosesi',
        kind: 'funeral',
        price: 5_000_000,
    };
    const service: Service = {
        id: 2,
        code: 'vehicle',
        name: 'Mobil jenazah',
        kind: 'other',
        price: 1_000_000,
    };
    const result = calculateEstimate(
        single,
        2,
        'installment',
        false,
        2,
        funeral,
        service,
    );
    assert.equal(result.total, 29_280_000n);
    assert.equal(
        result.details.find((row) => row.label === 'Sisa DP')?.amount,
        2_456_000n,
    );
    assert.equal(
        result.details.find((row) => row.label === 'Angsuran per bulan × 12')
            ?.amount,
        1_152_000n,
    );
});

void test('a cash-only package uses its cash price and expired quotes carry a notice', () => {
    const pack: CatalogItem = {
        ...single,
        product: {
            ...single.product,
            name: 'Paket Single 10',
            cash_only: true,
        },
        cash_promo_price: 90_000_000,
        cash_early_price: null,
        installment_promo_price: null,
    };
    const result = calculateEstimate(pack, 1, 'installment', false, 1);
    assert.equal(result.total, 90_000_000n);
    assert.equal(result.scheme, 'Tunai paket');
    assert.match(
        estimateText(
            pack,
            1,
            {
                name: 'Desember 2026',
                starts_at: '2026-12-01',
                ends_at: '2026-12-31',
                expired: true,
            },
            result,
            true,
        ),
        /Periode promo sudah berakhir/,
    );
});

void test('optional area cost scales with plot quantity', () => {
    const result = calculateEstimate(
        { ...single, area_service_price: 1_000_000 },
        2,
        'cash',
        true,
        1,
    );
    assert.equal(result.total, 18_000_000n);
});

const period = {
    name: 'Desember 2026',
    starts_at: '2026-12-01',
    ends_at: '2026-12-31',
    expired: false,
};
const prosesi: Service = {
    id: 1,
    code: 'standard',
    name: 'Prosesi',
    kind: 'funeral',
    price: 5_000_000,
};

void test('with installments only the plot price is paid in installments; area and services are separate', () => {
    const result = calculateEstimate(
        { ...single, area_service_price: 1_000_000 },
        2,
        'installment',
        true,
        1,
        prosesi,
    );
    assert.equal(result.separate, true);
    assert.equal(result.plotTotal, 17_280_000n);
    assert.deepEqual(
        result.extraRows.map((row) => [row.label, row.amount]),
        [
            ['Landscape', 2_000_000n],
            ['Prosesi × 1', 5_000_000n],
        ],
    );
    assert.equal(result.total, 17_280_000n + 7_000_000n);

    const text = estimateText(single, 2, period, result, true);
    assert.match(text, /\*Dibayar dengan cicilan: Rp 17\.280\.000\*/);
    assert.match(text, /\*Dibayar terpisah \(tidak dapat dicicil\)\*/);
    assert.match(text, /Prosesi × 1: Rp 5\.000\.000/);
    assert.match(text, /\*Total estimasi: Rp 24\.280\.000\*/);
});

void test('cash quotes list extras as additional services and quotes without extras stay unchanged', () => {
    const cash = calculateEstimate(single, 1, 'cash', false, 1, prosesi);
    assert.equal(cash.separate, false);
    const text = estimateText(single, 1, period, cash, false);
    assert.match(text, /Layanan tambahan/);
    assert.doesNotMatch(text, /Dibayar terpisah/);

    const plain = estimateText(
        single,
        1,
        period,
        calculateEstimate(single, 1, 'installment', false, 1),
        false,
    );
    assert.doesNotMatch(
        plain,
        /Dibayar terpisah|Layanan tambahan|Dibayar dengan cicilan/,
    );
});
