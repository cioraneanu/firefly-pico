<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {

    // An event is a tag with some extra details. Its name, description and end date live in the Firefly tag.
    public function up(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->boolean("is_event")->default(false);
            $table->date("event_start_date")->nullable();
            $table->decimal("event_budget", 20, 8)->nullable();
            $table->integer("event_currency_id")->nullable();
            $table->unsignedInteger("event_participants")->nullable();
            $table->timestamp("event_completed_at")->nullable();
        });
    }


    public function down(): void
    {
        Schema::table('tags', function (Blueprint $table) {
            $table->dropColumn(["is_event", "event_start_date", "event_budget", "event_currency_id", "event_participants", "event_completed_at"]);
        });
    }
};
