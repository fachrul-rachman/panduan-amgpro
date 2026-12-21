import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { driveSources, driveView } from '../../resources/js/lib/drive.ts';
import {
    parseBulkLines,
    parseGalleryRows,
} from '../../resources/js/lib/gallery-import.ts';

const link =
    'https://drive.google.com/file/d/SampleDriveIdForTests0000000A/view';

void test('bulk lines accept "name | link" or a bare link and never reuse a name', () => {
    const rows = parseBulkLines(
        `Single | ${link}\n\n${link}\n  ${link}  \nDouble | a | b | ${link}`,
        'Promo Bulanan',
        ['foto 1'],
    );
    assert.deepEqual(
        rows.map((row) => row.name),
        ['Single', 'Foto 2', 'Foto 3', 'Double | a | b'],
    );
    assert.ok(
        rows.every(
            (row) => row.url === link && row.category === 'Promo Bulanan',
        ),
    );
});

void test('spreadsheet rows need the Kategori, Nama, Link header and three columns', () => {
    assert.deepEqual(
        parseGalleryRows([
            ['Kategori', 'Nama', 'Link'],
            [],
            [' Sitemap ', 'Peta', link],
            ['Sitemap', 5, link],
        ]),
        [
            { category: 'Sitemap', name: 'Peta', url: link },
            { category: 'Sitemap', name: '5', url: link },
        ],
    );
    assert.throws(
        () =>
            parseGalleryRows([
                ['Nama', 'Link'],
                ['a', link],
            ]),
        /Judul kolom/,
    );
    assert.throws(
        () => parseGalleryRows([['Kategori', 'Nama', 'Link']]),
        /1 hingga 2.000/,
    );
    assert.throws(
        () =>
            parseGalleryRows([
                ['Kategori', 'Nama', 'Link'],
                ['a', 'b'],
            ]),
        /Baris 2/,
    );
});

void test('Drive picture sources and original link use the file id', () => {
    assert.equal(driveSources('abc', 520).length, 3);
    assert.ok(
        driveSources('abc', 520).every(
            (url) => url.includes('abc') && url.includes('520'),
        ),
    );
    assert.equal(driveView('abc'), 'https://drive.google.com/file/d/abc/view');
});
