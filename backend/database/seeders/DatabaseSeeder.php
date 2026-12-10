<?php

namespace Database\Seeders;

use App\Models\Task;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $samples = [
            ['Help Saman', 'Saman needs help with his software project'],
            ['Play Cricket', 'Plan the soft ball match on Sunday'],
            ['Takehome assignment', 'Finish the mid-term assignment'],
            ['Clean home', 'Need to clean the bedroom'],
            ['Buy books', 'Buy books for the next school year'],
        ];

        foreach ($samples as $i => [$title, $description]) {
            Task::factory()->create([
                'title' => $title,
                'description' => $description,
                'created_at' => now()->subMinutes(count($samples) - $i),
            ]);
        }
    }
}
