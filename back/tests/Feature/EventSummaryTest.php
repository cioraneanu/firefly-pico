<?php

namespace Tests\Feature;

use App\Models\Tag;
use App\Services\EventService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class EventSummaryTest extends TestCase
{
    use RefreshDatabase;

    /** Transaction groups returned by Firefly for the event's tag, each one a list of splits */
    private $groups = [];

    protected function setUp(): void
    {
        parent::setUp();
        Tag::create(['id' => 7, 'is_event' => true, 'event_currency_id' => 1, 'event_start_date' => '2026-12-11']);

        Http::fake(function ($request) {
            if (($request->header('Authorization')[0] ?? $request->header('authorization')[0] ?? '') !== 'Bearer test-token') {
                return Http::response(null, 401);
            }
            if (str_contains($request->url(), 'about/user')) {
                return Http::response(['data' => ['id' => '1']]);
            }
            if (str_contains($request->url(), 'tags/7/transactions')) {
                parse_str(parse_url($request->url(), PHP_URL_QUERY), $query);
                $pages = array_chunk($this->groups, (int)$query['limit']);
                return Http::response([
                    'data' => $pages[$query['page'] - 1] ?? [],
                    'meta' => ['pagination' => ['total_pages' => max(1, count($pages))]],
                ]);
            }
            if (str_contains($request->url(), 'tags/7')) {
                return Http::response(['data' => ['id' => '7', 'attributes' => ['tag' => 'Japan']]]);
            }
            return Http::response(['message' => 'Resource not found'], 404);
        });
    }

    private $journalId = 0;

    private function split($type, $amount, $category = null, $extra = [])
    {
        return $extra + [
                'transaction_journal_id' => (string)++$this->journalId,
                'type' => $type,
                'amount' => (string)$amount,
                'date' => '2026-12-12T00:00:00+02:00',
                'currency_id' => '1',
                'currency_code' => 'RON',
                'category_id' => $category ? (string)crc32($category) : null,
                'category_name' => $category,
                'tags' => ['Japan'],
            ];
    }

    private function addGroup(...$splits)
    {
        $this->groups[] = ['id' => (string)(count($this->groups) + 1), 'attributes' => ['transactions' => $splits]];
    }

    private function summary()
    {
        return $this->getJson('api/events/7/summary', ['Authorization' => 'Bearer test-token']);
    }

    private function addTrip()
    {
        $this->addGroup($this->split('withdrawal', 10000, 'Hotel'));
        // Outside the event's period: still counted, the tag decides
        $this->addGroup($this->split('withdrawal', 4000, 'Flights', ['date' => '2026-06-01T00:00:00+02:00']));
        $this->addGroup($this->split('withdrawal', 500));
        $this->addGroup($this->split('deposit', 500, 'Hotel'));
        $this->addGroup($this->split('deposit', 2000));
        $this->addGroup($this->split('transfer', 5000));
    }

    public function test_summary_of_a_trip()
    {
        $this->addTrip();
        $data = $this->summary()->assertOk()->json('data');

        $this->assertEquals(7, $data['event_id']);
        $this->assertEquals(1, $data['currency_id']);
        $this->assertEquals(14500, $data['expenses']);
        $this->assertEquals(2500, $data['income']);
        $this->assertEquals(12000, $data['net_cost']);
        $this->assertEquals(6, $data['transactions_count']);
        $this->assertTrue($data['is_complete']);
        $this->assertEquals([], $data['unconverted']);
    }

    public function test_categories_are_gross_expenses_in_descending_order()
    {
        $this->addTrip();
        $categories = $this->summary()->json('data.categories');

        $this->assertEquals(['Hotel', 'Flights', null], array_column($categories, 'category_name'));
        $this->assertEquals([10000, 4000, 500], array_column($categories, 'amount'));
        $this->assertEquals([68.97, 27.59, 3.45], array_column($categories, 'percentage'));
    }

    public function test_only_splits_with_the_tag_count()
    {
        $this->addGroup($this->split('withdrawal', 100), $this->split('withdrawal', 40, null, ['tags' => ['food']]));
        $data = $this->summary()->json('data');
        $this->assertEquals(100, $data['expenses']);
        $this->assertEquals(1, $data['transactions_count']);
    }

    public function test_empty_event_and_income_above_expenses()
    {
        $data = $this->summary()->assertOk()->json('data');
        $this->assertEquals([0, 0, 0, 0], [$data['expenses'], $data['income'], $data['net_cost'], $data['transactions_count']]);
        $this->assertEquals([], $data['categories']);

        $this->addGroup($this->split('withdrawal', 10));
        $this->addGroup($this->split('deposit', 30));
        $this->assertEquals(-20, $this->summary()->json('data.net_cost'));
    }

    public function test_recorded_amounts_in_the_event_currency_are_used_once()
    {
        $jpy = ['currency_id' => '9', 'currency_code' => 'JPY'];
        $this->addGroup($this->split('withdrawal', 100, 'Food'));
        $this->addGroup($this->split('withdrawal', 3000, 'Food', $jpy + ['foreign_amount' => '90', 'foreign_currency_id' => '1']));
        $this->addGroup($this->split('deposit', 1000, null, $jpy + ['pc_amount' => '30', 'primary_currency_id' => '1']));
        // A foreign amount in some other currency says nothing about the event's one
        $this->addGroup($this->split('withdrawal', 500, 'Food', $jpy + ['foreign_amount' => '3', 'foreign_currency_id' => '4', 'pc_amount' => '4', 'primary_currency_id' => '4']));

        $data = $this->summary()->json('data');
        $this->assertEquals([190, 30, 160], [$data['expenses'], $data['income'], $data['net_cost']]);

        $this->assertFalse($data['is_complete']);
        $this->assertCount(1, $data['unconverted']);
        $this->assertEquals(['9', 'JPY', 500, 0], [$data['unconverted'][0]['currency_id'], $data['unconverted'][0]['currency_code'], $data['unconverted'][0]['expenses'], $data['unconverted'][0]['income']]);
        $this->assertEquals([['category_id' => (string)crc32('Food'), 'category_name' => 'Food', 'amount' => 500]], $data['unconverted'][0]['categories']);

        // The original totals are kept as they were recorded
        $currencies = collect($data['currencies'])->keyBy('currency_code');
        $this->assertEquals([3500, 1000, 2500], [$currencies['JPY']['expenses'], $currencies['JPY']['income'], $currencies['JPY']['net_cost']]);
        $this->assertEquals(100, $currencies['RON']['net_cost']);
    }

    public function test_large_events_are_read_completely()
    {
        for ($i = 0; $i < 1203; $i++) {
            $this->addGroup($this->split('withdrawal', 0.1));
        }
        $data = $this->summary()->assertOk()->json('data');
        $this->assertEquals(120.3, $data['expenses']);
        $this->assertEquals(1203, $data['transactions_count']);
    }

    public function test_a_split_repeated_on_the_next_page_counts_once()
    {
        $split = $this->split('withdrawal', 10);
        $this->groups = [
            ['id' => '1', 'attributes' => ['transactions' => [$split]]],
            ['id' => '1', 'attributes' => ['transactions' => [$split]]],
        ];
        $data = $this->summary()->json('data');
        $this->assertEquals([10, 1], [$data['expenses'], $data['transactions_count']]);
    }

    public function test_too_many_transactions_fail_instead_of_a_partial_summary()
    {
        $group = ['id' => '1', 'attributes' => ['transactions' => [$this->split('withdrawal', 1)]]];
        $this->groups = array_fill(0, EventService::MAX_TRANSACTIONS + 1, $group);
        $this->summary()->assertStatus(422);
    }

    public function test_only_events_of_an_authenticated_user_have_a_summary()
    {
        $this->getJson('api/events/7/summary', ['Authorization' => 'Bearer bad-token'])->assertStatus(401);
        Tag::find(7)->update(['is_event' => false]);
        $this->summary()->assertStatus(404);
    }
}
