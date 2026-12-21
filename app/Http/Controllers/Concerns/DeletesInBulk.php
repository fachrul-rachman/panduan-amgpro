<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

trait DeletesInBulk
{
    /** @param class-string<Model> $model */
    protected function deleteMany(Request $request, string $model, string $what): RedirectResponse
    {
        $ids = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:2000'],
            'ids.*' => ['integer'],
        ])['ids'];
        $count = DB::transaction(fn () => $model::query()->whereIn('id', $ids)->delete());

        return back()->with('success', "$count $what berhasil dihapus.");
    }
}
