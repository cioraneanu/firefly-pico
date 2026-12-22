<?php

namespace Tests\Feature;

use App\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class TagEventTest extends TestCase
{
    use RefreshDatabase;

    private $headers = ['Authorization' => 'Bearer test-token'];

    private $event = [
        'tag' => 'Japan',
        'date' => '2026-12-20',
        'icon' => 'IconPlane',
        'parent_id' => null,
        'is_todo' => false,
        'is_event' => true,
        'event_start_date' => '2026-12-11',
        'event_budget' => '28000.00',
        'event_currency_id' => '1',
        'event_participants' => 3,
        'event_completed_at' => null,
    ];

    protected function setUp(): void
    {
        parent::setUp();

        Http::fake(fn($request) => Http::response([
            'data' => $request->method() === 'GET' && !str_contains($request->url(), 'tags/7')
                ? [['id' => '7', 'attributes' => ['tag' => 'Japan']], ['id' => '8', 'attributes' => ['tag' => 'food']]]
                : ['id' => '7', 'attributes' => ['tag' => 'Japan', 'date' => '2026-12-20T00:00:00+02:00']],
        ]));
    }

    private function save($data, $method = 'putJson')
    {
        return $this->$method($method === 'putJson' ? 'api/tags/7' : 'api/tags', $data, $this->headers);
    }

    private function assertEventAttributes($attributes)
    {
        $this->assertTrue($attributes['is_event']);
        $this->assertEquals('2026-12-11', $attributes['event_start_date']);
        $this->assertEquals(28000, $attributes['event_budget']);
        $this->assertEquals(1, $attributes['event_currency_id']);
        $this->assertEquals(3, $attributes['event_participants']);
        $this->assertNull($attributes['event_completed_at']);
    }

    public function test_event_metadata_is_saved_and_returned()
    {
        $this->assertEventAttributes($this->save($this->event, 'postJson')->assertOk()->json('data.attributes'));
        $this->assertEventAttributes($this->getJson('api/tags/7', $this->headers)->assertOk()->json('data.attributes'));

        $list = $this->getJson('api/tags', $this->headers)->assertOk()->json('data');
        $this->assertEventAttributes($list[0]['attributes']);
        $this->assertArrayNotHasKey('is_event', $list[1]['attributes']);
    }

    public function test_ordinary_tag_is_not_an_event()
    {
        $attributes = $this->save(['tag' => 'food', 'icon' => 'IconPizza'], 'postJson')->assertOk()->json('data.attributes');
        $this->assertFalse($attributes['is_event']);
        $this->assertEquals('IconPizza', $attributes['icon']);
    }

    public function test_update_without_event_fields_keeps_the_stored_configuration()
    {
        $this->save($this->event, 'postJson')->assertOk();

        $attributes = $this->save(['tag' => 'Japan 2026', 'icon' => 'IconMap'])->assertOk()->json('data.attributes');
        $this->assertEventAttributes($attributes);
        $this->assertEquals('IconMap', $attributes['icon']);
    }

    public function test_update_without_todo_field_keeps_the_todo_tag()
    {
        Tag::create(['id' => 7, 'is_todo' => true]);
        $this->save(['tag' => 'to check', 'icon' => 'IconMap'])->assertOk();
        $this->assertTrue((bool)Tag::find(7)->is_todo);
    }

    public function test_event_can_be_completed_reopened_and_converted_to_a_tag()
    {
        $this->save($this->event, 'postJson')->assertOk();

        $completedAt = $this->save(['event_completed_at' => '2026-12-22T10:30:00.000Z'])->assertOk()->json('data.attributes.event_completed_at');
        $this->assertStringStartsWith('2026-12-22T10:30:00', $completedAt);
        $this->assertNull($this->save(['event_completed_at' => null])->assertOk()->json('data.attributes.event_completed_at'));

        // The metadata stays, so converting it back is not a loss
        $attributes = $this->save(['is_event' => false])->assertOk()->json('data.attributes');
        $this->assertFalse($attributes['is_event']);
        $this->assertEquals('2026-12-11', $attributes['event_start_date']);
    }

    public function test_invalid_events_are_rejected()
    {
        $invalid = [
            'tag' => ['tag' => ''],
            'date' => ['date' => '2026-12-10'],
            'event_budget' => ['event_budget' => 0],
            'event_participants' => ['event_participants' => 0],
            'event_start_date' => ['event_start_date' => 'soon'],
            'is_event' => ['is_todo' => true],
        ];
        foreach ($invalid as $field => $data) {
            $this->save($data + $this->event, 'postJson')->assertStatus(422)->assertJsonValidationErrors($field);
        }
        $this->assertDatabaseCount('tags', 0);
        Http::assertNothingSent();
    }

    public function test_optional_event_fields_can_be_empty()
    {
        $this->save(['tag' => 'Party', 'is_event' => true, 'date' => null, 'event_start_date' => null, 'event_budget' => null, 'event_participants' => null], 'postJson')->assertOk();
    }

    public function test_a_stored_todo_tag_cannot_become_an_event_and_the_reverse()
    {
        Tag::create(['id' => 7, 'is_todo' => true]);
        $this->save(['tag' => 'to check', 'is_event' => true])->assertStatus(422);

        Tag::find(7)->update(['is_todo' => false, 'is_event' => true]);
        $this->save(['tag' => 'Japan', 'is_todo' => true])->assertStatus(422);
    }

    public function test_parent_is_cleared_by_null_and_kept_when_missing()
    {
        $this->save(['tag' => 'fuel', 'parent_id' => 8])->assertOk()->assertJsonPath('data.attributes.parent_id', 8);
        $this->save(['tag' => 'fuel'])->assertOk()->assertJsonPath('data.attributes.parent_id', 8);
        $this->save(['tag' => 'fuel', 'parent_id' => null])->assertOk()->assertJsonPath('data.attributes.parent_id', null);
    }

    // PostgreSQL and MySQL return the full scale of a decimal column as text
    public function test_budget_is_a_number_without_trailing_zeros()
    {
        $this->assertSame(28000.0, (new Tag())->setRawAttributes(['event_budget' => '28000.00000000'])->event_budget);
        $this->assertNull((new Tag())->setRawAttributes(['event_budget' => null])->event_budget);
    }
}
