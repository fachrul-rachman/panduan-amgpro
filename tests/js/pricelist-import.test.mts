import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readSheet } from 'read-excel-file/node';
import {
    parsePriceRows,
    readPricelist,
} from '../../resources/js/lib/pricelist-import.ts';
import { priceFields, type Product } from '../../resources/js/types/pricing.ts';

const products: Product[] = [
    {
        id: 1,
        code: 'single',
        name: 'Single',
        capacity: 1,
        dimensions: '1,5 x 3 (4,5)',
        cash_only: false,
        area_service_type: 'Landscape',
    },
];
const headers = ['Kode Produk', ...priceFields.map(([, label]) => label)];
const values = [
    'single',
    500_000,
    10_000_000,
    8_000_000,
    7_840_000,
    10_800_000,
    8_640_000,
    1_728_000,
    576_000,
    0,
    20,
    2,
];

void test('CSV import preserves the exact nominal prices and maps product codes', async () => {
    const file = new File(
        [headers.join(',') + '\n' + values.join(',')],
        'preview.csv',
    );
    const [row] = await readPricelist(file, products);
    assert.equal(row.product_id, 1);
    assert.equal(row.cash_early_price, 7_840_000);
    assert.equal(row.monthly_installment, 576_000);
});

void test('Excel workbook rows map through the same pricing parser', async () => {
    const rows = await readSheet(
        fileURLToPath(
            new URL('../fixtures/pricing-preview.xlsx', import.meta.url),
        ),
    );
    const [row] = parsePriceRows(rows, products);
    assert.equal(row.cash_promo_price, 8_000_000);
    assert.equal(row.installment_promo_price, 8_640_000);
});

void test('reject duplicate product codes, unknown codes and formatted nominal values', () => {
    assert.throws(
        () => parsePriceRows([headers, values, values], products),
        /lebih dari sekali/,
    );
    assert.throws(
        () =>
            parsePriceRows(
                [headers, ['unknown', ...values.slice(1)]],
                products,
            ),
        /tidak ditemukan/,
    );
    assert.throws(
        () =>
            parsePriceRows(
                [headers, ['single', '500.000', ...values.slice(2)]],
                products,
            ),
        /tanpa pemisah ribuan/,
    );
});
