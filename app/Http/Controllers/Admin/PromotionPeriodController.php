<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Pricelist;
use App\Models\PromotionPeriod;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PromotionPeriodController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $this->save($request);

        return back()->with('success', 'Periode promo berhasil ditambahkan.');
    }

    public function update(Request $request, PromotionPeriod $period): RedirectResponse
    {
        $this->save($request, $period);

        return back()->with('success', 'Periode promo berhasil diperbarui.');
    }

    public function destroy(PromotionPeriod $period): RedirectResponse
    {
        $period->delete();

        return back()->with('success', 'Periode promo berhasil dihapus.');
    }

    private function save(Request $request, ?PromotionPeriod $period = null): void
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'pricelist_id' => ['required', 'integer', 'exists:pricelists,id'],
            'starts_at' => ['required', 'date_format:Y-m-d'],
            'ends_at' => ['required', 'date_format:Y-m-d', 'after_or_equal:starts_at'],
        ]);

        try {
            DB::transaction(function () use ($data, $period): void {
                $list = Pricelist::query()->where('id', $data['pricelist_id'])->lockForUpdate()->firstOrFail();
                if (! $list->items()->exists()) {
                    throw ValidationException::withMessages(['pricelist_id' => 'Pricelist belum memiliki harga produk.']);
                }
                $overlap = PromotionPeriod::query()
                    ->whereDate('starts_at', '<=', $data['ends_at'])
                    ->whereDate('ends_at', '>=', $data['starts_at'])
                    ->when($period, fn ($query) => $query->whereKeyNot($period?->id))
                    ->exists();
                if ($overlap) {
                    throw ValidationException::withMessages(['starts_at' => 'Tanggal periode promo tidak boleh tumpang tindih.']);
                }
                if ($period) {
                    $period->update($data);
                } else {
                    PromotionPeriod::query()->create($data);
                }
            });
        } catch (QueryException $e) {
            if ($e->getCode() === '23P01') {
                throw ValidationException::withMessages(['starts_at' => 'Tanggal periode promo tidak boleh tumpang tindih.']);
            }
            throw $e;
        }
    }
}
