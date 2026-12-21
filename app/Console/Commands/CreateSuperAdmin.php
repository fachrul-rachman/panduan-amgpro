<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class CreateSuperAdmin extends Command
{
    protected $signature = 'amg:create-super-admin';

    protected $description = 'Create an individual Super Admin account';

    public function handle(): int
    {
        $name = $this->ask('Name');
        $email = Str::lower((string) $this->ask('Email'));
        $password = $this->secret('Password (minimum 12 characters)');
        $confirmation = $this->secret('Confirm password');
        $validator = Validator::make(
            ['name' => $name, 'email' => $email, 'password' => $password, 'password_confirmation' => $confirmation],
            [
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'email', 'max:255', 'unique:users,email'],
                'password' => ['required', 'string', 'min:12', 'max:72', 'confirmed'],
            ],
        );

        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }

        $user = new User($validator->validated());
        $user->role = User::ROLE_SUPER_ADMIN;
        $user->save();
        $this->info('Super Admin created.');

        return self::SUCCESS;
    }
}
