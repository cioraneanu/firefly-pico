<?php

namespace App\Http\Controllers;

use App\Authorizations\BaseAuthorization;
use App\Http\Controllers\Base\BaseControllerFirefly;
use App\Models\Tag;
use App\Services\TagService;
use App\Validations\TagValidation;
use Illuminate\Http\Request;


class TagController extends BaseControllerFirefly
{

    public function __construct()
    {
        parent::__construct("/api/v1/tags", Tag::class);
    }

    // ---------------------------

    public function create(Request $request)
    {
        TagValidation::validateCreate($request);
        return parent::create($request);
    }

    public function update(Request $request)
    {
        TagValidation::validateUpdate($request);
        return parent::update($request);
    }

    // ---------------------------


    protected function onPostSave($item)
    {

        // We should only have 1 tag marked as to-do. Clear any old ones...
        if (request()->is_todo) {
            Tag::where('is_todo', true)->update(['is_todo' => false]);
        }

        // Fields missing from the request keep their stored value. The totals are only written by computeTotal
        $fill = request()->only(array_diff(Tag::$extraFields, ['total_amount', 'total_currency_id']));
        $tag = Tag::updateOrCreate(['id' => fget($item, 'data.id')], $fill)->refresh();

        foreach (Tag::$extraFields as $field) {
            fset($item, "data.attributes.$field", $tag->$field);
        }
        return $item;
    }

    // ---------------------------

    public function computeTotal(Request $request)
    {
        BaseAuthorization::checkUser();
        return $this->respond(['data' => app(TagService::class)->computeTotal($request->id)]);
    }

}
