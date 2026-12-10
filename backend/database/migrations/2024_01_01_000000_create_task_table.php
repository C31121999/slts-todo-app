<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255);
            $table->text('description');
            $table->boolean('is_completed')->default(false);
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            // Serves the only hot query: WHERE is_completed = 0 ORDER BY created_at DESC LIMIT 5.
            // The InnoDB primary key (id) is implicitly appended, which also covers the id tie-break.
            $table->index(['is_completed', 'created_at'], 'task_is_completed_created_at_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task');
    }
};
