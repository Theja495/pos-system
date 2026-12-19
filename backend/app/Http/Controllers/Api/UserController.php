<?php

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Models\\User;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Hash;
use Illuminate\\Validation\\Rule;
use Illuminate\\Validation\\ValidationException;

class UserController extends Controller
{
    public function index()
    {
        return User::query()->select(['id', 'name', 'email', 'role', 'is_active', 'created_at', 'updated_at'])
            ->orderBy('name')->paginate(100);
    }

    public function store(Request $request)
    {
        $actor = $request->user();
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email', 'max:180', 'unique:users,email'],
            'password' => ['required', 'string', 'min:12', 'max:200'],
            'role' => ['required', Rule::in($actor->role === 'owner' ? ['admin', 'manager', 'cashier', 'owner'] : ['admin', 'manager', 'cashier'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['password'] = Hash::make($data['password']);
        $data['is_active'] = $data['is_active'] ?? true;
        $user = User::create($data);

        return response()->json($this->safeUser($user), 201);
    }

    public function update(Request $request, User $user)
    {
        $actor = $request->user();
        if ($user->role === 'owner' && $actor->role !== 'owner') {
            return response()->json(['message' => 'Only the owner can manage an owner account.'], 403);
        }
        if ($user->id === $actor->id && ($request->boolean('is_active') === false || ($request->filled('role') && $request->input('role') !== $actor->role))) {
            throw ValidationException::withMessages(['user' => ['You cannot disable or change your own role.']]);
        }

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'email' => ['sometimes', 'required', 'email', 'max:180', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'nullable', 'string', 'min:12', 'max:200'],
            'role' => ['sometimes', 'required', Rule::in($actor->role === 'owner' ? ['admin', 'manager', 'cashier', 'owner'] : ['admin', 'manager', 'cashier'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        if (array_key_exists('password', $data)) {
            if ($data['password'] === null || $data['password'] === '') unset($data['password']);
            else $data['password'] = Hash::make($data['password']);
        }
        $user->update($data);

        return $this->safeUser($user->fresh());
    }

    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot delete your own account.'], 422);
        }
        if ($user->role === 'owner') {
            return response()->json(['message' => 'Owner accounts cannot be deleted here.'], 422);
        }
        $user->delete();
        return response()->noContent();
    }

    private function safeUser(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role', 'is_active', 'created_at', 'updated_at']);
    }
}
