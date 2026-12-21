<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\DeletesInBulk;
use App\Http\Controllers\Controller;
use App\Models\Faq;
use App\Models\FaqCategory;
use App\Services\FaqImport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FaqController extends Controller
{
    use DeletesInBulk;

    public function index(string $tab = 'faq'): Response
    {
        return Inertia::render('admin/faq', [
            'categories' => FaqCategory::query()->withCount('faqs')->orderBy('position')->orderBy('id')->get(),
            'faqs' => Faq::query()->orderBy('position')->orderBy('id')->get(['id', 'faq_category_id', 'question', 'answer', 'position']),
            'tab' => $tab,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Faq::query()->create($this->validated($request) + ['position' => (int) Faq::query()->max('position') + 1]);

        return back()->with('success', 'FAQ berhasil ditambahkan.');
    }

    public function update(Request $request, Faq $faq): RedirectResponse
    {
        $faq->update($this->validated($request, $faq));

        return back()->with('success', 'FAQ berhasil diperbarui.');
    }

    public function destroy(Faq $faq): RedirectResponse
    {
        $faq->delete();

        return back()->with('success', 'FAQ berhasil dihapus.');
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        return $this->deleteMany($request, Faq::class, 'FAQ');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Faq $faq = null): array
    {
        $data = $request->validate([
            'faq_category_id' => ['required', 'integer', 'exists:faq_categories,id'],
            'question' => ['required', 'string', 'max:500', function (string $attribute, mixed $value, \Closure $fail) use ($faq): void {
                $duplicate = Faq::query()->whereRaw('lower(question) = ?', [FaqImport::key((string) $value)])
                    ->when($faq, fn ($query) => $query->whereKeyNot($faq?->id))->exists();
                if ($duplicate) {
                    $fail('Pertanyaan sudah ada.');
                }
            }],
            'answer' => ['required', 'string', 'max:20000'],
            'position' => [$faq ? 'required' : 'nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        return array_filter($data, fn ($value) => $value !== null);
    }
}
