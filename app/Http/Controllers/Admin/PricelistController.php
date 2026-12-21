<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pricelist;
use App\Models\PricelistItem;
use App\Services\PricelistRows;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PricelistController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'copy_from' => ['nullable', 'integer', 'exists:pricelists,id'],
        ]);
        DB::transaction(function () use ($request, $data): void {
            $list = Pricelist::query()->create(['name' => $data['name'], 'created_by' => $request->user()?->id]);
            if (! empty($data['copy_from'])) {
                $source = Pricelist::query()->where('id', $data['copy_from'])->lockForUpdate()->firstOrFail();
                foreach ($source->items as $item) {
                    $copy = $item->replicate();
                    $copy->pricelist_id = $list->id;
                    $copy->save();
                }
            }
        });

        return back()->with('success', 'Pricelist berhasil ditambahkan.');
    }

    public function update(Request $request, Pricelist $pricelist): RedirectResponse
    {
        $pricelist->update($request->validate(['name' => ['required', 'string', 'max:100']]));

        return back()->with('success', 'Pricelist berhasil diperbarui.');
    }

    public function destroy(Pricelist $pricelist): RedirectResponse
    {
        DB::transaction(function () use ($pricelist): void {
            $list = Pricelist::query()->lockForUpdate()->findOrFail($pricelist->id);
            if ($list->periods()->exists()) {
                throw ValidationException::withMessages(['delete' => 'Pricelist masih digunakan oleh periode promo.']);
            }
            $list->delete();
        });

        return back()->with('success', 'Pricelist berhasil dihapus.');
    }

    public function preview(Request $request, Pricelist $pricelist, PricelistRows $validator): JsonResponse
    {
        return response()->json(['rows' => $validator->validate($request->all())]);
    }

    public function saveItems(Request $request, Pricelist $pricelist, PricelistRows $validator): RedirectResponse
    {
        DB::transaction(function () use ($request, $pricelist, $validator): void {
            $list = Pricelist::query()->lockForUpdate()->findOrFail($pricelist->id);
            $rows = $validator->validate($request->all(), lockProducts: true);
            $values = array_map(fn (array $row) => ['pricelist_id' => $list->id, ...$row], $rows);
            PricelistItem::query()->upsert($values, ['pricelist_id', 'product_id'], [...PricelistItem::MONEY_FIELDS, 'discount_rate', 'early_discount_rate']);
        });

        return back()->with('success', 'Harga berhasil disimpan.');
    }

    public function destroyItems(Request $request, Pricelist $pricelist): RedirectResponse
    {
        $ids = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:2000'],
            'ids.*' => ['integer'],
        ])['ids'];
        $count = DB::transaction(function () use ($pricelist, $ids): int {
            $list = Pricelist::query()->lockForUpdate()->findOrFail($pricelist->id);
            $targets = $list->items()->whereIn('id', $ids);
            $count = $targets->count();
            if ($list->periods()->exists() && $list->items()->count() - $count < 1) {
                throw ValidationException::withMessages(['delete' => 'Pricelist yang digunakan periode promo harus memiliki minimal satu harga.']);
            }
            $targets->delete();

            return $count;
        });

        return back()->with('success', "$count harga berhasil dihapus.");
    }

    public function destroyItem(Pricelist $pricelist, PricelistItem $item): RedirectResponse
    {
        DB::transaction(function () use ($pricelist, $item): void {
            $list = Pricelist::query()->lockForUpdate()->findOrFail($pricelist->id);
            $target = $list->items()->findOrFail($item->id);
            if ($list->periods()->exists() && $list->items()->count() === 1) {
                throw ValidationException::withMessages(['delete' => 'Pricelist yang digunakan periode promo harus memiliki minimal satu harga.']);
            }
            $target->delete();
        });

        return back()->with('success', 'Harga berhasil dihapus.');
    }
}
