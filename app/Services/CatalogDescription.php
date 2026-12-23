<?php

namespace App\Services;

use App\Models\CatalogEntry;
use App\Models\Product;

/** Builds a product's WhatsApp catalog description from the shared template. Prices are never included. */
class CatalogDescription
{
    /** @var array<string, string> variable => meaning, listed on the administration page */
    public const VARIABLES = [
        'nama' => 'Nama produk',
        'pembuka' => 'Kalimat pembuka (per produk)',
        'spesifikasi' => 'Kapasitas, dimensi, luas, dan walkway (otomatis)',
        'pembayaran' => 'Pilihan pembayaran (otomatis)',
        'info_tambahan' => 'Informasi tambahan (per produk)',
        'ajakan' => 'Ajakan chat (otomatis)',
    ];

    public const DEFAULT_TEMPLATE = "{pembuka}\n\n📐 SPESIFIKASI KAVLING\n{spesifikasi}\n\n💳 PILIHAN PEMBAYARAN\n{pembayaran}\n\n📌 INFORMASI TAMBAHAN\n{info_tambahan}\n\n{ajakan}";

    public function render(string $template, Product $product, ?CatalogEntry $entry): string
    {
        $text = strtr($template !== '' ? $template : self::DEFAULT_TEMPLATE, [
            '{nama}' => $product->name,
            '{pembuka}' => $entry->intro ?? '',
            '{spesifikasi}' => ($entry->specification ?? '') !== '' ? $entry->specification : $this->specification($product, $entry->walkway ?? ''),
            '{pembayaran}' => $product->cash_only ? '▪ Tunai' : "▪ Tunai\n▪ Cicilan Syariah hingga 12 bulan",
            '{info_tambahan}' => $entry->extra_info ?? '',
            '{ajakan}' => '📲 Silakan chat untuk informasi harga, ketersediaan kavling, '.($product->cash_only ? '' : 'cicilan, ').'dan jadwal kunjungan lokasi.',
        ]);

        // An empty per-product part must not leave a wide gap.
        return trim(preg_replace("/\n{3,}/", "\n\n", str_replace("\r", '', $text)) ?? $text);
    }

    /** @return list<string> variables in the template that do not exist */
    public static function unknownVariables(string $template): array
    {
        preg_match_all('/\{([^{}\n]*)\}/u', $template, $matches);

        return array_values(array_unique(array_diff($matches[1], array_keys(self::VARIABLES))));
    }

    private function specification(Product $product, string $walkway): string
    {
        $capacity = $product->capacity;
        $lines = ["▪ Kapasitas maksimal: $capacity orang ($capacity lubang makam)"];
        // Stored as "3,5 x 3,9 (13,65)": the size, then the area in brackets.
        if (preg_match('/^(.+?)\s*x\s*(.+?)\s*\((.+)\)$/u', $product->dimensions, $part)) {
            $lines[] = "▪ Dimensi: $part[1] × $part[2] meter";
            $lines[] = "▪ Luas kavling: $part[3] m²";
        } else {
            $lines[] = "▪ Dimensi: $product->dimensions";
        }
        if ($walkway !== '') {
            $lines[] = "▪ Lebar walkway: $walkway meter";
        }

        return implode("\n", $lines);
    }
}
