<?php
namespace App\Console\Commands;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
class MakePosAdmin extends Command
{
    protected $signature = 'pos:make-admin';
    protected $description = 'Create or update the initial POS owner account interactively';
    public function handle(): int
    {
        $name = trim((string)$this->ask('Admin full name'));
        $email = strtolower(trim((string)$this->ask('Admin email address')));
        if ($name === '' || !filter_var($email,FILTER_VALIDATE_EMAIL)) {
            $this->error('A name and valid email address are required.');
            return self::FAILURE;
        }
        $password = (string)$this->secret('Admin password (minimum 12 characters)');
        if (strlen($password) < 12) {
            $this->error('Password must contain at least 12 characters.');
            return self::FAILURE;
        }
        $confirmation = (string)$this->secret('Confirm admin password');
        if (!hash_equals($password,$confirmation)) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }
        $user = User::updateOrCreate(['email'=>$email],['name'=>$name,'password'=>Hash::make($password),'role'=>'owner','is_active'=>true]);
        $this->info("Owner account ready for {$user->email}. Password was not displayed.");
        return self::SUCCESS;
    }
}