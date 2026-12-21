<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdditionalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdditionalServiceController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        AdditionalService::query()->create($request->validate($this->rules() + [
            'code' => ['required', 'string', 'max:80', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('additional_services')],
        ]));

        return back()->with('success', 'Layanan berhasil ditambahkan.');
    }

    public function update(Request $request, AdditionalService $service): RedirectResponse
    {
        $service->update($request->validate($this->rules()));

        return back()->with('success', 'Layanan berhasil diperbarui.');
    }

    public function destroy(AdditionalService $service): RedirectResponse
    {
        $service->delete();

        return back()->with('success', 'Layanan berhasil dihapus.');
    }

    /** @return array<string, mixed> */
    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'price' => ['required', 'integer', 'min:0', 'max:1000000000000'],
            'kind' => ['required', Rule::in(['funeral', 'other'])],
        ];
    }
}
