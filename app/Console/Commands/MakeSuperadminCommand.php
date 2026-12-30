<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeSuperadminCommand extends Command
{
    protected $signature = 'lineage:make-superadmin
                            {email : The email address of the registered user}
                            {--revoke : Revoke superadmin privileges instead of granting them}';

    protected $description = 'Grant or revoke Superadmin privileges for a Lineage user account';

    public function handle(): int
    {
        $email = strtolower(trim((string) $this->argument('email')));
        $revoke = (bool) $this->option('revoke');

        $user = User::where('email', $email)->first();
        if (! $user) {
            $this->error("No user found with email: {$email}");

            return self::FAILURE;
        }

        $user->update(['is_superadmin' => ! $revoke]);

        if ($revoke) {
            $this->info("Revoked superadmin privileges from {$user->name} ({$user->email}).");
        } else {
            $this->info("Granted superadmin privileges to {$user->name} ({$user->email}).");
        }

        return self::SUCCESS;
    }
}
