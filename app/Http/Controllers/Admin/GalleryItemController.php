<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\DeletesInBulk;
use App\Http\Controllers\Controller;
use App\Models\GalleryItem;
use App\Services\GalleryRows;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class GalleryItemController extends Controller
{
    use DeletesInBulk;

    public function update(Request $request, GalleryItem $item): RedirectResponse
    {
        $data = $request->validate([
            'gallery_category_id' => ['required', 'integer', 'exists:gallery_categories,id'],
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'string', 'max:2048'],
            'position' => ['required', 'integer', 'min:1', 'max:100000'],
            'product_ids' => ['sometimes', 'array'],
            'product_ids.*' => ['integer', 'distinct', 'exists:products,id'],
        ]);
        $driveId = GalleryRows::driveId($data['url']);
        if ($driveId === null) {
            throw ValidationException::withMessages(['url' => 'Gunakan link file gambar Google Drive (https).']);
        }
        $siblings = GalleryItem::query()->where('gallery_category_id', $data['gallery_category_id'])->whereKeyNot($item->id);
        if ((clone $siblings)->whereRaw('lower(name) = ?', [GalleryRows::key($data['name'])])->exists()) {
            throw ValidationException::withMessages(['name' => 'Nama foto sudah ada pada kategori ini.']);
        }
        if ((clone $siblings)->where('drive_id', $driveId)->exists()) {
            throw ValidationException::withMessages(['url' => 'Foto ini sudah ada pada kategori yang sama.']);
        }
        $item->update(['gallery_category_id' => $data['gallery_category_id'], 'name' => trim($data['name']), 'drive_id' => $driveId, 'position' => $data['position']]);
        // An empty list removes every tag; a request without the field keeps them.
        if ($request->has('product_ids')) {
            $item->products()->sync($data['product_ids'] ?? []);
        }

        return back()->with('success', 'Foto berhasil diperbarui.');
    }

    public function destroy(GalleryItem $item): RedirectResponse
    {
        $item->delete();

        return back()->with('success', 'Foto berhasil dihapus.');
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        return $this->deleteMany($request, GalleryItem::class, 'foto');
    }
}
