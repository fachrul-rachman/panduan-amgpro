<?php

namespace App\Services;

/**
 * @phpstan-import-type Catalog from PricingCatalog
 *
 * Resolves {produk.field}, {layanan.kode} and {periode.nama} variables of a
 * quick-reply template from the PricingCatalog data the calculator uses.
 */
class ReplyTemplate
{
    /** @var array<string, array{0: string, 1: string}> field => [kind, label] */
    public const FIELDS = [
        'harga_normal' => ['money', 'Harga normal tunai'],
        'harga_promo' => ['money', 'Harga promo tunai 14 hari'],
        'harga_7_hari' => ['money', 'Harga promo tunai 7 hari'],
        'hemat_7_hari' => ['money', 'Selisih harga normal dan harga 7 hari'],
        'booking_fee' => ['money', 'Booking fee'],
        'cicilan_harga_normal' => ['money', 'Harga normal cicilan'],
        'cicilan_harga_promo' => ['money', 'Harga promo cicilan'],
        'hemat_cicilan' => ['money', 'Selisih harga normal dan promo cicilan'],
        'dp' => ['money', 'DP termasuk booking fee'],
        'sisa_dp' => ['money', 'Sisa DP setelah booking fee'],
        'cicilan_bulanan' => ['money', 'Angsuran per bulan'],
        'biaya_area' => ['money', 'Biaya area per kavling'],
        'diskon' => ['percent', 'Diskon utama'],
        'diskon_tambahan' => ['percent', 'Tambahan diskon 7 hari'],
        'kapasitas' => ['text', 'Jumlah lubang'],
        'ukuran' => ['text', 'Ukuran kavling'],
    ];

    public const EXPIRED_NOTICE = 'PERHATIAN: Periode promo %s sudah berakhir. Harga di bawah merupakan referensi terakhir.';

    /**
     * @param  Catalog  $catalog  PricingCatalog::current()
     * @return array{text: string, errors: list<string>}
     */
    public function render(string $template, array $catalog): array
    {
        $items = [];
        foreach ($catalog['items'] as $item) {
            $items[$item['product']['code']] = $item;
        }
        $services = array_column($catalog['services'], null, 'code');
        $period = $catalog['period'];
        $errors = [];
        $usesPrices = false;

        $text = preg_replace_callback('/\{([^{}\n]*)\}/u', function (array $match) use ($items, $services, $period, &$errors, &$usesPrices): string {
            $token = $match[0];
            if (! preg_match('/^([a-z0-9]+(?:-[a-z0-9]+)*)\.([a-z0-9_-]+)(?:\*([1-9][0-9]?))?$/', $match[1], $part)) {
                $errors[] = "Variabel $token tidak dikenal.";

                return $token;
            }
            [, $scope, $name] = $part;
            $multiplier = (int) ($part[3] ?? 1);

            if ($scope === 'periode') {
                if ($name !== 'nama' || $multiplier !== 1) {
                    $errors[] = "Variabel $token tidak dikenal.";

                    return $token;
                }
                if ($period === null) {
                    $errors[] = "$token: belum ada periode promo.";

                    return $token;
                }

                return $period['name'];
            }

            if ($scope === 'layanan') {
                $value = $services[$name]['price'] ?? null;
                $kind = 'money';
                if ($value === null) {
                    $errors[] = "$token: layanan \"$name\" tidak ditemukan.";

                    return $token;
                }
            } else {
                if (! isset(self::FIELDS[$name])) {
                    $errors[] = "Variabel $token tidak dikenal.";

                    return $token;
                }
                $kind = self::FIELDS[$name][0];
                $item = $items[$scope] ?? null;
                if ($item === null) {
                    $errors[] = "$token: produk \"$scope\" tidak ada pada pricelist yang berlaku.";

                    return $token;
                }
                $value = $this->value($item, $name);
                if ($value === null) {
                    $errors[] = "$token: data tidak tersedia untuk produk ini.";

                    return $token;
                }
            }
            if ($multiplier > 1 && $kind !== 'money') {
                $errors[] = "$token: pengali hanya berlaku untuk nominal rupiah.";

                return $token;
            }
            $usesPrices = $usesPrices || $kind !== 'text';

            return match ($kind) {
                'money' => 'Rp '.number_format($value * $multiplier, 0, ',', '.'),
                'percent' => rtrim(rtrim(number_format((float) $value, 2, ',', ''), '0'), ',').'%',
                default => (string) $value,
            };
        }, $template) ?? $template;

        if ($usesPrices && $errors === [] && ($period['expired'] ?? false)) {
            $text = sprintf(self::EXPIRED_NOTICE, $period['name'])."\n\n".$text;
        }

        return ['text' => $text, 'errors' => array_values(array_unique($errors))];
    }

    /** @param array<string, mixed> $item */
    private function value(array $item, string $field): int|float|string|null
    {
        return match ($field) {
            'harga_normal' => $item['cash_normal_price'],
            'harga_promo' => $item['cash_promo_price'],
            'harga_7_hari' => $item['cash_early_price'],
            'hemat_7_hari' => $item['cash_early_price'] === null ? null : $item['cash_normal_price'] - $item['cash_early_price'],
            'booking_fee' => $item['booking_fee'],
            'cicilan_harga_normal' => $item['installment_normal_price'],
            'cicilan_harga_promo' => $item['installment_promo_price'],
            'hemat_cicilan' => $item['installment_normal_price'] === null ? null : $item['installment_normal_price'] - $item['installment_promo_price'],
            'dp' => $item['down_payment'],
            'sisa_dp' => $item['down_payment'] === null ? null : $item['down_payment'] - $item['booking_fee'],
            'cicilan_bulanan' => $item['monthly_installment'],
            'biaya_area' => $item['area_service_price'] ?: null,
            'diskon' => $item['discount_rate'],
            'diskon_tambahan' => $item['early_discount_rate'],
            'kapasitas' => $item['product']['capacity'],
            'ukuran' => preg_replace('/^(.+?)\s*\((.+)\)$/u', '$1 m ($2 m²)', $item['product']['dimensions']) ?? $item['product']['dimensions'],
            default => null,
        };
    }
}
