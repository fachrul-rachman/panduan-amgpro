import { driveView } from './drive.ts';
import { downloadCsv } from './table-file.ts';
import type {
    AdminGalleryCategory,
    AdminGalleryItem,
    GalleryInputRow,
} from '../types/content.ts';

const headers = ['Kategori', 'Nama', 'Link'];

const text = (value: unknown) =>
    typeof value === 'string' || typeof value === 'number'
        ? String(value).trim()
        : '';

/** Rows of a CSV/XLSX file with the header Kategori | Nama | Link. */
export function parseGalleryRows(rows: unknown[][]): GalleryInputRow[] {
    const [header, ...data] = rows.filter((row) =>
        row.some((cell) => text(cell)),
    );
    if (
        !header ||
        header.map((cell) => text(cell).toLowerCase()).join('|') !==
            headers.map((cell) => cell.toLowerCase()).join('|')
    )
        throw new Error('Judul kolom harus Kategori, Nama, Link.');
    if (!data.length || data.length > 2000)
        throw new Error('Impor 1 hingga 2.000 baris.');
    return data.map((row, index) => {
        if (row.length !== headers.length)
            throw new Error(`Baris ${index + 2}: jumlah kolom tidak sesuai.`);
        return {
            category: text(row[0]),
            name: text(row[1]),
            url: text(row[2]),
        };
    });
}

/**
 * Lines of "Nama | link" (or just "link") for one category. A missing name
 * becomes "Foto 1", "Foto 2", … skipping names already in use.
 */
export function parseBulkLines(
    input: string,
    category: string,
    takenNames: string[],
): GalleryInputRow[] {
    const taken = new Set(takenNames.map((name) => name.toLowerCase()));
    let counter = 0;
    return input
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => {
            const parts = line.split('|');
            const url = (parts.pop() ?? '').trim();
            let name = parts.join('|').trim();
            if (!name) {
                do name = `Foto ${++counter}`;
                while (taken.has(name.toLowerCase()));
            }
            taken.add(name.toLowerCase());
            return { category, name, url };
        });
}

export function exportGallery(
    categories: AdminGalleryCategory[],
    items: AdminGalleryItem[],
) {
    const rows = categories.flatMap((category) =>
        items
            .filter((item) => item.gallery_category_id === category.id)
            .map((item) => [
                category.name,
                item.name,
                driveView(item.drive_id),
            ]),
    );
    downloadCsv('Gallery-AMG.csv', [headers, ...rows]);
}
