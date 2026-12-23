<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryCategory;
use App\Services\GalleryRows;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class GalleryCategoryController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        GalleryCategory::query()->create($this->validated($request) + ['position' => (int) GalleryCategory::query()->max('position') + 1]);

        return back()->with('success', 'Kategori gallery berhasil ditambahkan.');
    }

    public function update(Request $request, GalleryCategory $category): RedirectResponse
    {
        $category->update($this->validated($request, $category));

        return back()->with('success', 'Kategori gallery berhasil diperbarui.');
    }

    public function destroy(GalleryCategory $category): RedirectResponse
    {
        if ($category->is_monthly_promo) {
            throw ValidationException::withMessages(['delete' => 'Kategori promo bulanan tidak dapat dihapus.']);
        }
        if ($category->role !== null) {
            throw ValidationException::withMessages(['delete' => 'Kategori ini dipakai menu WA Business dan tidak dapat dihapus.']);
        }
        if ($category->items()->exists()) {
            throw ValidationException::withMessages(['delete' => 'Kategori masih memiliki foto.']);
        }
        $category->delete();

        return back()->with('success', 'Kategori gallery berhasil dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?GalleryCategory $category = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:60', Rule::unique('gallery_categories')->ignore($category), function (string $attribute, mixed $value, \Closure $fail): void {
                if (GalleryRows::key((string) $value) === 'semua') {
                    $fail('Nama kategori ini tidak dapat digunakan.');
                }
            }],
            'position' => [$category ? 'required' : 'nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        return array_filter($data, fn ($value) => $value !== null);
    }
}
