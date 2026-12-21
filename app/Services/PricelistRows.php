<?php

namespace App\Services;

use App\Models\PricelistItem;
use App\Models\Product;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class PricelistRows
{
    /** @param array<string, mixed> $input
     * @return list<array<string, mixed>>
     */
    public function validate(array $input, bool $lockProducts = false): array
    {
        $rules = [
            'rows' => ['required', 'array', 'min:1', 'max:2000', 'list'],
            'rows.*' => ['required', 'array'],
            'rows.*.product_id' => ['required', 'integer', 'distinct', 'exists:products,id'],
            'rows.*.discount_rate' => ['nullable', 'numeric', 'between:0,100', 'decimal:0,2'],
            'rows.*.early_discount_rate' => ['nullable', 'numeric', 'between:0,100', 'decimal:0,2'],
        ];
        foreach (PricelistItem::MONEY_FIELDS as $field) {
            $required = in_array($field, ['booking_fee', 'cash_normal_price', 'cash_promo_price'], true);
            $rules["rows.*.$field"] = [$required ? 'required' : 'nullable', 'integer', 'min:0', 'max:1000000000000'];
        }

        $data = Validator::make($input, $rules)->validate();
        $rows = $data['rows'];
        $query = Product::query()->whereIn('id', array_column($rows, 'product_id'))->orderBy('id');
        if ($lockProducts) {
            $query->lockForUpdate();
        }
        $products = $query->get()->keyBy('id');
        $errors = [];
        $normalized = [];

        foreach ($rows as $index => $row) {
            $product = $products->get((int) $row['product_id']);
            if ($product === null) {
                $errors["rows.$index.product_id"] = 'Produk sudah tidak tersedia.';

                continue;
            }
            $price = ['product_id' => $product->id];
            foreach (PricelistItem::MONEY_FIELDS as $field) {
                $price[$field] = isset($row[$field]) ? (int) $row[$field] : null;
            }
            foreach (['discount_rate', 'early_discount_rate'] as $field) {
                $price[$field] = isset($row[$field]) ? (float) $row[$field] : null;
            }

            if ($price['cash_promo_price'] <= 0 || $price['cash_promo_price'] > $price['cash_normal_price'] || $price['booking_fee'] > $price['cash_promo_price']) {
                $errors["rows.$index.cash_promo_price"] = 'Harga promo harus positif, tidak melebihi harga normal, dan mencakup booking fee.';
            }
            $regularFields = ['cash_early_price', 'installment_normal_price', 'installment_promo_price', 'down_payment', 'monthly_installment'];
            if ($product->cash_only) {
                foreach ($regularFields as $field) {
                    if ($price[$field] !== null) {
                        $errors["rows.$index.$field"] = 'Paket tunai tidak memiliki harga tujuh hari atau cicilan.';
                    }
                }
            } else {
                foreach ($regularFields as $field) {
                    if ($price[$field] === null) {
                        $errors["rows.$index.$field"] = 'Wajib diisi untuk produk reguler.';
                    }
                }
                if ($price['cash_early_price'] !== null && ($price['cash_early_price'] > $price['cash_promo_price'] || $price['cash_early_price'] < $price['booking_fee'] || $price['cash_early_price'] <= 0)) {
                    $errors["rows.$index.cash_early_price"] = 'Harga tujuh hari harus positif, tidak melebihi promo tunai, dan mencakup booking fee.';
                }
                if ($price['installment_promo_price'] !== null && $price['installment_normal_price'] !== null && $price['down_payment'] !== null && $price['monthly_installment'] !== null) {
                    $promo = $price['installment_promo_price'];
                    $dp = $price['down_payment'];
                    if ($promo <= 0 || $promo > $price['installment_normal_price'] || $dp < $price['booking_fee'] || abs($dp - $promo * 0.2) > 1 || abs($dp + 12 * $price['monthly_installment'] - $promo) > 7) {
                        $errors["rows.$index.installment_promo_price"] = 'Periksa harga cicilan, DP 20% termasuk booking fee, dan angsuran 12 bulan.';
                    }
                }
            }
            if ($price['area_service_price'] > 0 && $product->area_service_type === null) {
                $errors["rows.$index.area_service_price"] = 'Produk tidak mendukung layanan area.';
            }
            if (($price['early_discount_rate'] ?? 0) > 0 && ($product->cash_only || $price['cash_early_price'] === null)) {
                $errors["rows.$index.early_discount_rate"] = 'Diskon tambahan hanya berlaku untuk harga tujuh hari.';
            }
            $normalized[] = $price;
        }
        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }

        return $normalized;
    }
}
