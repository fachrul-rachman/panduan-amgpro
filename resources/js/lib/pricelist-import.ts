import {
    priceFields,
    type PriceAmounts,
    type PriceRow,
    type Product,
    type Pricelist,
} from '../types/pricing.ts';
import { ApiError, postJson } from './post-json.ts';
import { downloadCsv, readTable } from './table-file.ts';

const headers = ['Kode Produk', ...priceFields.map(([, label]) => label)];

export function emptyAmounts(): PriceAmounts {
    return Object.fromEntries(
        priceFields.map(([key]) => [key, null]),
    ) as PriceAmounts;
}

export async function readPricelist(
    file: File,
    products: Product[],
): Promise<PriceRow[]> {
    const rows = await readTable(file);
    return parsePriceRows(rows, products);
}

export function parsePriceRows(
    rows: unknown[][],
    products: Product[],
): PriceRow[] {
    const [header, ...data] = rows.filter((row) =>
        row.some((cell) => cell !== null && cell !== ''),
    );
    const normalize = (value: unknown) =>
        typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (
        !header ||
        header.map(normalize).join('|') !== headers.map(normalize).join('|')
    ) {
        throw new Error(
            'Judul kolom tidak sesuai. Gunakan template CSV yang tersedia.',
        );
    }
    if (!data.length || data.length > 2000)
        throw new Error('Impor 1 hingga 2.000 baris.');
    const seen = new Set<number>();
    return data.map((row, index) => {
        const number = index + 2;
        if (row.length !== headers.length)
            throw new Error(`Baris ${number}: jumlah kolom tidak sesuai.`);
        const product = products.find(
            (entry) => entry.code === normalize(row[0]),
        );
        if (!product)
            throw new Error(`Baris ${number}: kode produk tidak ditemukan.`);
        if (seen.has(product.id))
            throw new Error(
                `Baris ${number}: produk tercantum lebih dari sekali.`,
            );
        seen.add(product.id);
        const amounts = emptyAmounts();
        for (const [i, [field, label]] of priceFields.entries()) {
            const cell = row[i + 1];
            if (cell === null || cell === undefined || cell === '') continue;
            if (typeof cell !== 'number' && typeof cell !== 'string') {
                throw new Error(
                    `Baris ${number}: ${label} harus berupa angka.`,
                );
            }
            const text = String(cell).trim();
            const rate = field.endsWith('_rate');
            if (!(rate ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/).test(text)) {
                throw new Error(
                    `Baris ${number}: ${label} harus berupa angka tanpa pemisah ribuan.`,
                );
            }
            amounts[field] = Number(text.replace(',', '.'));
        }
        return { product_id: product.id, ...amounts };
    });
}

export function exportPricelist(list: Pricelist, products: Product[]) {
    const rows = products.map((product) => {
        const item = list.items.find(
            (entry) => entry.product_id === product.id,
        );
        return [
            product.code,
            ...priceFields.map(([field]) => item?.[field] ?? ''),
        ];
    });
    downloadCsv(`pricelist-${list.id}.csv`, [headers, ...rows]);
}

export async function previewPricelist(
    id: number,
    rows: PriceRow[],
): Promise<PriceRow[]> {
    try {
        const result = await postJson<{ rows: PriceRow[] }>(
            `/admin/pricelists/${id}/preview`,
            { rows },
        );
        return result.rows;
    } catch (error) {
        if (error instanceof ApiError && Object.keys(error.errors).length) {
            throw new Error(
                Object.entries(error.errors)
                    .map(([key, messages]) => {
                        const index = key.match(/^rows\.(\d+)\./)?.[1];
                        return `${index !== undefined ? `Baris ${Number(index) + 2}: ` : ''}${messages.join(', ')}`;
                    })
                    .join('\n'),
            );
        }
        throw new Error(
            error instanceof ApiError
                ? error.message
                : 'Pratinjau gagal. Silakan coba lagi.',
        );
    }
}
