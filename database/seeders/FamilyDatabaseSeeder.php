<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class FamilyDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('Refusing to run FamilyDatabaseSeeder in production.');

            return;
        }

        User::firstOrCreate(
            ['email' => 'jsobeya@gmail.com'],
            ['name' => 'Jonnie Sunday Obeya', 'password' => Hash::make('password'), 'is_superadmin' => true]
        );

        $this->call(ObeyaRoyalFamilySeeder::class);
    }
}
