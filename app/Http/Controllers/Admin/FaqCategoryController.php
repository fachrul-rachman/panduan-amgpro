<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FaqCategory;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class FaqCategoryController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        FaqCategory::query()->create($this->validated($request) + ['position' => (int) FaqCategory::query()->max('position') + 1]);

        return back()->with('success', 'Kategori FAQ berhasil ditambahkan.');
    }

    public function update(Request $request, FaqCategory $category): RedirectResponse
    {
        $category->update($this->validated($request, $category));

        return back()->with('success', 'Kategori FAQ berhasil diperbarui.');
    }

    public function destroy(FaqCategory $category): RedirectResponse
    {
        if ($category->faqs()->exists()) {
            throw ValidationException::withMessages(['delete' => 'Kategori masih memiliki FAQ.']);
        }
        $category->delete();

        return back()->with('success', 'Kategori FAQ berhasil dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?FaqCategory $category = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('faq_categories')->ignore($category)],
            'position' => [$category ? 'required' : 'nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        return array_filter($data, fn ($value) => $value !== null);
    }
}
