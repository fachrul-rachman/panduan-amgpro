<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('admin/users', [
            'users' => User::query()->orderBy('name')->orderBy('id')->get(['id', 'name', 'email', 'role']),
            'currentUserId' => $request->user()?->id,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateUser($request);
        $user = new User;
        $user->fill($data);
        $user->role = $data['role'];
        $user->save();

        return back()->with('success', 'Akun berhasil ditambahkan.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $data = $this->validateUser($request, $user);

        DB::transaction(function () use ($request, $user, $data): void {
            $this->lockAdministrators($request);
            $current = User::query()->findOrFail($user->id);

            if ($request->user()?->id === $current->id && $data['role'] !== User::ROLE_SUPER_ADMIN) {
                throw ValidationException::withMessages(['role' => 'Anda tidak dapat mengubah peran akun sendiri.']);
            }

            if (empty($data['password'])) {
                unset($data['password']);
            }

            $current->fill($data);
            $current->role = $data['role'];
            $current->save();
        });

        return back()->with('success', 'Akun berhasil diperbarui.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        DB::transaction(function () use ($request, $user): void {
            $this->lockAdministrators($request);

            if ($request->user()?->id === $user->id) {
                throw ValidationException::withMessages(['delete' => 'Anda tidak dapat menghapus akun sendiri.']);
            }

            User::query()->findOrFail($user->id)->delete();
        });

        return back()->with('success', 'Akun berhasil dihapus.');
    }

    /**
     * Serialize role changes and deletion of Super Admin accounts.
     */
    private function lockAdministrators(Request $request): void
    {
        $administrators = User::query()->where('role', User::ROLE_SUPER_ADMIN)
            ->orderBy('id')->lockForUpdate()->get(['id']);

        abort_unless($administrators->contains('id', $request->user()?->id), 403);
    }

    /** @return array{name: string, email: string, role: string, password?: string|null} */
    private function validateUser(Request $request, ?User $user = null): array
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user?->id)],
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_SUPER_ADMIN])],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:12', 'max:72', 'confirmed'],
        ]);

        return [
            'name' => $request->string('name')->toString(),
            'email' => $request->string('email')->toString(),
            'role' => $request->string('role')->toString(),
            'password' => $request->filled('password') ? $request->string('password')->toString() : null,
        ];
    }
}
