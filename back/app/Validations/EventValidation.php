<?php

namespace App\Validations;

use App\Exceptions\GeneralException;
use App\Http\Controllers\Base\BaseController;
use App\Models\Tag;
use Illuminate\Http\Request;


class EventValidation
{
    public static function validateSummary(Request $request)
    {
        if (!Tag::where('id', $request->id)->where('is_event', true)->exists()) {
            throw new GeneralException("Event not found", BaseController::HTTP_CODE_NOT_FOUND);
        }
    }
}
