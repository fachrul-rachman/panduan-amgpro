import Papa from 'papaparse';
import { readSheet } from 'read-excel-file/browser';

/** Reads the first worksheet of an .xlsx file, or a .csv file, as rows of cells. */
export async function readTable(file: File): Promise<unknown[][]> {
    if (file.size > 5_000_000) throw new Error('Ukuran file maksimal 5 MB.');
    if (/\.xlsx$/i.test(file.name)) return await readSheet(file);
    if (/\.csv$/i.test(file.name)) {
        const parsed = Papa.parse<string[]>(await file.text(), {
            skipEmptyLines: 'greedy',
        });
        if (parsed.errors.length)
            throw new Error('CSV tidak terbaca. Periksa pemisah kolom.');
        return parsed.data;
    }
    throw new Error('Gunakan file Excel .xlsx atau CSV.');
}

/** Downloads rows as a UTF-8 CSV that spreadsheet programs cannot run as formulas. */
export function downloadCsv(filename: string, rows: unknown[][]) {
    const blob = new Blob(
        ['\ufeff', Papa.unparse(rows, { escapeFormulae: true })],
        {
            type: 'text/csv;charset=utf-8',
        },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
