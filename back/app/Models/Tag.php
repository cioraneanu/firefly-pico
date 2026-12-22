<?php

namespace App\Models;


class Tag extends BaseModel
{
    protected $fillable = [
        'id',
        'icon',
        'parent_id',
        'is_todo',
        'is_event',
        'event_start_date',
        'event_budget',
        'event_currency_id',
        'event_participants',
        'event_completed_at',
        'total_amount',
        'total_currency_id',
    ];

    protected $casts = [
        'is_event' => 'boolean',
        'event_budget' => 'float',
        'event_completed_at' => 'datetime',
    ];

    public static $extraFields = [
        'icon',
        'parent_id',
        'is_todo',
        'is_event',
        'event_start_date',
        'event_budget',
        'event_currency_id',
        'event_participants',
        'event_completed_at',
        'total_amount',
        'total_currency_id'
    ];

    protected $with = [];


    // ------------------------------ Scopes ---------------------------------

//     public function scopeSearch(Builder $query, $search = null)
//     {
//         if (!$search)
//             return $query;
//
//         return applyWhereLike($query, 'name', $search);
//     }


}
