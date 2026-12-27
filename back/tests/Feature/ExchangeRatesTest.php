<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ExchangeRatesTest extends TestCase
{
    use RefreshDatabase;

    private function fakeApis($coingecko)
    {
        Http::fake(function ($request) use ($coingecko) {
            $url = $request->url();
            if (str_contains($url, 'about/user')) {
                return Http::response(['data' => ['id' => '1']]);
            }
            if (str_contains($url, 'open.er-api.com')) {
                return Http::response(['time_last_update_utc' => 'Sat, 27 Dec 2026 00:00:01 +0000', 'rates' => ['USD' => 1, 'EUR' => 0.9]]);
            }
            if (str_contains($url, 'fxratesapi.com')) {
                return Http::response(['rates' => ['USD' => 1, 'BTC' => 0.00002]]);
            }
            if (str_contains($url, 'coingecko.com')) {
                return $coingecko();
            }
            return Http::response(null, 404);
        });
    }

    private function rates()
    {
        Cache::flush();
        $response = $this->getJson('api/currencies/exchange', ['Authorization' => 'Bearer test-token']);
        $response->assertOk();
        return $response->json('rates');
    }

    public function test_xno_rate_comes_from_coingecko_in_units_per_usd()
    {
        $this->fakeApis(fn() => Http::response(['nano' => ['usd' => 0.25]]));

        $rates = $this->rates();

        $this->assertEqualsWithDelta(4.0, $rates['XNO'], 1e-9);
        $this->assertEquals(0.9, $rates['EUR']);
        $this->assertEquals(0.00002, $rates['BTC']);
    }

    public function test_coingecko_failure_leaves_other_rates_intact()
    {
        $this->fakeApis(fn() => Http::response(null, 500));

        $rates = $this->rates();

        $this->assertArrayNotHasKey('XNO', $rates);
        $this->assertEquals(0.9, $rates['EUR']);
    }

    public function test_xno_is_listed_as_a_currency()
    {
        $this->fakeApis(fn() => Http::response(['nano' => ['usd' => 0.25]]));
        Cache::flush();

        $codes = collect($this->getJson('api/currencies/exchange', ['Authorization' => 'Bearer test-token'])->json('currencies'))->pluck('code');

        $this->assertContains('XNO', $codes);
    }
}
