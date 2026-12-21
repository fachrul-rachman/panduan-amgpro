<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\DeletesInBulk;
use App\Http\Controllers\Controller;
use App\Models\ImportantLink;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LinkController extends Controller
{
    use DeletesInBulk;

    public function index(): Response
    {
        return Inertia::render('admin/links', [
            'links' => ImportantLink::query()->orderBy('position')->orderBy('id')->get(['id', 'label', 'url', 'position']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        ImportantLink::query()->create($this->validated($request) + ['position' => (int) ImportantLink::query()->max('position') + 1]);

        return back()->with('success', 'Link berhasil ditambahkan.');
    }

    public function update(Request $request, ImportantLink $link): RedirectResponse
    {
        $link->update($this->validated($request, true));

        return back()->with('success', 'Link berhasil diperbarui.');
    }

    public function destroy(ImportantLink $link): RedirectResponse
    {
        $link->delete();

        return back()->with('success', 'Link berhasil dihapus.');
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        return $this->deleteMany($request, ImportantLink::class, 'link');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, bool $existing = false): array
    {
        $data = $request->validate([
            'label' => ['required', 'string', 'max:150'],
            'url' => ['required', 'string', 'max:2048', 'url:https', function (string $attribute, mixed $value, \Closure $fail): void {
                if (parse_url((string) $value, PHP_URL_USER) !== null) {
                    $fail('URL tidak boleh memuat nama pengguna atau kata sandi.');
                }
            }],
            'position' => [$existing ? 'required' : 'nullable', 'integer', 'min:1', 'max:100000'],
        ]);

        return array_filter($data, fn ($value) => $value !== null);
    }
}
