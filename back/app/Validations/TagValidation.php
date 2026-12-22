<?php

namespace App\Validations;

use App\Models\Tag;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;


class TagValidation
{
    public static function validateCreate(Request $request)
    {
        self::commonValidation($request);
    }

    public static function validateUpdate(Request $request)
    {
        self::commonValidation($request, Tag::find($request->id));
    }

    // -----------

    private static function commonValidation(Request $request, ?Tag $tag = null)
    {
        $request->validate([
            'is_todo' => 'nullable|boolean',
            'is_event' => 'boolean',
        ]);

        if (!$request->boolean('is_event', (bool)$tag?->is_event)) {
            return;
        }

        $request->validate([
            'tag' => $request->isMethod('post') ? 'required' : 'sometimes|required',
            'event_start_date' => 'nullable|date_format:Y-m-d',
            'date' => ['nullable', 'date', ...($request->event_start_date ? ['after_or_equal:event_start_date'] : [])],
            'event_budget' => 'nullable|numeric|gt:0',
            'event_currency_id' => 'nullable|integer',
            'event_participants' => 'nullable|integer|min:1',
            'event_completed_at' => 'nullable|date',
        ]);

        if ($request->boolean('is_todo', (bool)$tag?->is_todo)) {
            throw ValidationException::withMessages(['is_event' => 'A to-do tag cannot also be an event.']);
        }
    }
}
