<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\FaqImport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FaqImportController extends Controller
{
    public function preview(Request $request, FaqImport $import): JsonResponse
    {
        $file = $request->validate(['file' => ['required', 'file', 'extensions:docx', 'max:10240']])['file'];

        return response()->json(['rows' => $import->plan(['rows' => $import->readDocx($file->getRealPath())])]);
    }

    public function store(Request $request, FaqImport $import): RedirectResponse
    {
        $plan = DB::transaction(function () use ($request, $import): array {
            $plan = $import->plan($request->all(), lock: true);
            $import->apply($plan);

            return $plan;
        });
        $count = fn (string $action) => count(array_filter($plan, fn (array $row) => $row['action'] === $action));

        return back()->with('success', "Import selesai: {$count('new')} baru, {$count('update')} diperbarui, {$count('same')} tidak berubah.");
    }
}
