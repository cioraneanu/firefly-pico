<?php

namespace App\Http\Controllers;

use App\Authorizations\BaseAuthorization;
use App\Http\Controllers\Base\BaseController;
use App\Services\EventService;
use App\Validations\EventValidation;
use Illuminate\Http\Request;


class EventController extends BaseController
{
    public function getSummary(Request $request)
    {
        BaseAuthorization::checkUser();
        EventValidation::validateSummary($request);
        $summary = app(EventService::class)->computeSummary($request->id);
        return $this->respond(['data' => $summary]);
    }
}
