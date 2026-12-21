<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Concerns\DeletesInBulk;
use App\Http\Controllers\Controller;
use App\Models\AdditionalService;
use App\Models\Product;
use App\Models\QuickReplyTopic;
use App\Services\PricingCatalog;
use App\Services\ReplyTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class QuickReplyController extends Controller
{
    use DeletesInBulk;

    public function __construct(private PricingCatalog $pricing, private ReplyTemplate $templates) {}

    public function index(): Response
    {
        $catalog = $this->pricing->current();

        return Inertia::render('admin/quick-replies', [
            'topics' => QuickReplyTopic::query()->orderBy('position')->orderBy('id')->get()->map(fn (QuickReplyTopic $topic) => [
                ...$topic->only(['id', 'name', 'prompt', 'message_1', 'message_2', 'position']),
                'problems' => array_merge(
                    $this->templates->render($topic->message_1, $catalog)['errors'],
                    $this->templates->render($topic->message_2, $catalog)['errors'],
                ),
            ]),
            'products' => Product::query()->orderBy('id')->get(['code', 'name']),
            'services' => AdditionalService::query()->orderBy('id')->get(['code', 'name']),
            'fields' => collect(ReplyTemplate::FIELDS)->map(fn (array $field, string $name) => ['name' => $name, 'label' => $field[1]])->values(),
            'period' => $catalog['period'],
        ]);
    }

    public function preview(Request $request): JsonResponse
    {
        $data = $request->validate(['message_1' => ['required', 'string', 'max:5000'], 'message_2' => ['required', 'string', 'max:5000']]);
        $catalog = $this->pricing->current();

        return response()->json(['messages' => [
            $this->templates->render($data['message_1'], $catalog),
            $this->templates->render($data['message_2'], $catalog),
        ]]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        QuickReplyTopic::query()->create($data + ['position' => (int) QuickReplyTopic::query()->max('position') + 1]);

        return back()->with('success', 'Topik balas cepat berhasil ditambahkan.');
    }

    public function update(Request $request, QuickReplyTopic $topic): RedirectResponse
    {
        $topic->update($this->validated($request, $topic));

        return back()->with('success', 'Topik balas cepat berhasil diperbarui.');
    }

    public function destroy(QuickReplyTopic $topic): RedirectResponse
    {
        $topic->delete();

        return back()->with('success', 'Topik balas cepat berhasil dihapus.');
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        return $this->deleteMany($request, QuickReplyTopic::class, 'topik balas cepat');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?QuickReplyTopic $topic = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('quick_reply_topics')->ignore($topic)],
            'prompt' => ['required', 'string', 'max:255'],
            'message_1' => ['required', 'string', 'max:5000'],
            'message_2' => ['required', 'string', 'max:5000'],
            'position' => [$topic ? 'required' : 'nullable', 'integer', 'min:1', 'max:100000'],
        ]);
        $catalog = $this->pricing->current();
        $errors = [];
        foreach (['message_1', 'message_2'] as $field) {
            $errors[$field] = $this->templates->render($data[$field], $catalog)['errors'];
        }
        if (array_filter($errors) !== []) {
            throw ValidationException::withMessages($errors);
        }

        return array_filter($data, fn ($value) => $value !== null);
    }
}
