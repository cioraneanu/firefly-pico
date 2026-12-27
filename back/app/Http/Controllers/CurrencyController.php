<?php

namespace App\Http\Controllers;

use App\Exceptions\GeneralException;
use App\Http\Controllers\Base\BaseController;
use App\Http\Controllers\Base\BaseControllerFirefly;
use App\Utils\CurrencyUtils;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;


class CurrencyController extends BaseControllerFirefly
{

    public function __construct()
    {
        parent::__construct("/api/v1/currencies");
    }

    // ---------------------------


    public function exchangeRates()
    {
        if (!getUser()) {
            throw new GeneralException("Unauthorized", BaseController::HTTP_CODE_UNAUTHORIZED);
        }

        $date = Carbon::now()->startOfDay()->format("Y-m-d");
        $cacheKey = "exchange_$date";
        return Cache::remember($cacheKey, 60 * 60 * 24 * 5, function () {
            $rates = collect();
            $updatedAt = null;

            // Fetch rates from ExchangeRate API
            $exchangeRateAPIResponse = Http::get("https://open.er-api.com/v6/latest/USD");

            if ($exchangeRateAPIResponse->status() === self::HTTP_CODE_OK) {
                $exchangeRateAPIBody = $exchangeRateAPIResponse->json();
                $exchangeRateAPIRates = collect(fget($exchangeRateAPIBody, 'rates'));
                $rates = $rates->merge($exchangeRateAPIRates);
                $updatedAt = Carbon::parse(fget($exchangeRateAPIBody, 'time_last_update_utc'))->startOfDay()->format("Y-m-d");
            }


            // Fetch rates from FXRates API
            $fxRatesAPIResponse = Http::get("https://api.fxratesapi.com/latest");
            if ($fxRatesAPIResponse->status() === self::HTTP_CODE_OK) {
                $fxRates = collect(fget($fxRatesAPIResponse->json(), 'rates'));
                // Merge rates, prioritizing rates from the first API
                $rates = $fxRates->merge($rates);
            }

            // Nano (XNO) is not in either API above: take its USD price from CoinGecko's
            // keyless endpoint. It only fills a missing rate and never fails the request.
            if (!$rates->has('XNO')) {
                try {
                    $coingeckoResponse = Http::timeout(10)->get("https://api.coingecko.com/api/v3/simple/price", [
                        'ids' => 'nano',
                        'vs_currencies' => 'usd',
                    ]);
                    $nanoUsd = $coingeckoResponse->status() === self::HTTP_CODE_OK ? fget($coingeckoResponse->json(), 'nano.usd') : null;
                    if (is_numeric($nanoUsd) && $nanoUsd > 0) {
                        $rates->put('XNO', 1 / $nanoUsd);
                    }
                } catch (\Throwable $e) {
                    Log::warning("Could not fetch the XNO rate: " . $e->getMessage());
                }
            }

            return [
                'date' => $updatedAt,
                'rates' => $rates,
                'currencies' => CurrencyUtils::CURRENCIES
            ];
        });
    }


}
