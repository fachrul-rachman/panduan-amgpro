<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ProductController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        Product::query()->create($request->validate($this->rules() + [
            'code' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::notIn(['layanan', 'periode']), Rule::unique('products')],
        ]));

        return back()->with('success', 'Produk berhasil ditambahkan.');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $data = $request->validate($this->rules());

        DB::transaction(function () use ($product, $data): void {
            $product = Product::query()->lockForUpdate()->findOrFail($product->id);
            if ((bool) $data['cash_only'] !== $product->cash_only && $product->prices()->exists()) {
                throw ValidationException::withMessages(['cash_only' => 'Skema produk yang sudah memiliki harga tidak dapat diubah.']);
            }
            if (empty($data['area_service_type']) && $product->prices()->where('area_service_price', '>', 0)->exists()) {
                throw ValidationException::withMessages(['area_service_type' => 'Produk masih memiliki biaya area pada pricelist.']);
            }
            $product->update($data);
        });

        return back()->with('success', 'Produk berhasil diperbarui.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        DB::transaction(function () use ($product): void {
            $product = Product::query()->lockForUpdate()->findOrFail($product->id);
            if ($product->prices()->exists()) {
                throw ValidationException::withMessages(['delete' => 'Produk masih digunakan pada pricelist.']);
            }
            $product->delete();
        });

        return back()->with('success', 'Produk berhasil dihapus.');
    }

    /** @return array<string, mixed> */
    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'capacity' => ['required', 'integer', 'between:1,100'],
            'dimensions' => ['required', 'string', 'max:100'],
            'cash_only' => ['required', 'boolean'],
            'area_service_type' => ['nullable', Rule::in(['Landscape', 'Tomb & landscape'])],
        ];
    }
}
