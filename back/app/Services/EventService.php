<?php

namespace App\Services;

use App\Models\Tag;

class EventService
{
    const MAX_TRANSACTIONS = 5000;
    const PAGE_SIZE = 200;

    /**
     * Total the splits carrying the event's tag, whatever their date: withdrawals are expenses, deposits income
     * and transfers only count as transactions. More than MAX_TRANSACTIONS fail, a partial summary is never returned.
     *
     * The totals are in the event's currency and only use amounts recorded in it. The other splits are listed
     * under "unconverted" in their own currency, for the client to estimate with its exchange rates.
     */
    public function computeSummary($eventId)
    {
        $transactionService = app(TransactionService::class);
        $currencyId = Tag::find($eventId)->event_currency_id;

        $tagUrl = config('app.firefly_url') . "/api/v1/tags/$eventId";
        $tagName = fget($transactionService->getFromFirefly($tagUrl), 'data.attributes.tag');

        $splits = [];
        $groupIds = [];
        foreach ($transactionService->getTransactionGroups("$tagUrl/transactions", [], self::MAX_TRANSACTIONS, self::PAGE_SIZE) as $group) {
            foreach (fget($group, 'attributes.transactions') ?? [] as $split) {
                if (in_array($tagName, fget($split, 'tags') ?? [])) {
                    // Keyed: Firefly paginates by journal, so a group can come back on the next page
                    $splits[fget($split, 'transaction_journal_id')] = $split;
                    $groupIds[fget($group, 'id')] = true;
                }
            }
        }

        [$converted, $unconverted] = fcollect(array_values($splits))
            ->filter(fn($split) => in_array(fget($split, 'type'), ['withdrawal', 'deposit']))
            ->map(fn($split) => $split + ['event_amount' => self::recordedAmount($split, $currencyId)])
            ->partition(fn($split) => $split['event_amount'] !== null);

        $totals = self::totals($converted, 'event_amount');

        return [
            'event_id' => (int)$eventId,
            'currency_id' => $currencyId,
            ...$totals,
            'transactions_count' => count($groupIds),
            'is_complete' => $unconverted->isEmpty(),
            'categories' => self::categories($converted, 'event_amount')->map(fn($category) => $category + [
                    'percentage' => $totals['expenses'] ? round($category['amount'] / $totals['expenses'] * 100, 2) : 0,
                ])->all(),
            'currencies' => self::byCurrency($converted->concat($unconverted)),
            'unconverted' => self::byCurrency($unconverted, true),
        ];
    }

    // ---------------------------

    /**
     * The split's amount as Firefly recorded it in the given currency: the main, foreign or primary amount. Null when there is none.
     */
    private static function recordedAmount($split, $currencyId)
    {
        $amounts = ['currency_id' => 'amount', 'foreign_currency_id' => 'foreign_amount', 'primary_currency_id' => 'pc_amount'];
        foreach ($amounts as $currencyField => $amountField) {
            $amount = fget($split, $amountField);
            if ($currencyId && fget($split, $currencyField) == $currencyId && is_numeric($amount)) {
                return (float)$amount;
            }
        }
        return null;
    }

    private static function totals($splits, $amountField = 'amount')
    {
        $sum = fn($type) => round($splits->where('type', $type)->sum(fn($split) => (float)$split[$amountField]), 8);
        [$expenses, $income] = [$sum('withdrawal'), $sum('deposit')];
        return ['expenses' => $expenses, 'income' => $income, 'net_cost' => round($expenses - $income, 8)];
    }

    /** Gross expenses per category, highest first. A null category_id holds the uncategorized ones. */
    private static function categories($splits, $amountField = 'amount')
    {
        return $splits->where('type', 'withdrawal')
            ->groupBy(fn($split) => fget($split, 'category_id') ?: '')
            ->map(fn($items) => [
                'category_id' => fget($items->first(), 'category_id') ?: null,
                'category_name' => fget($items->first(), 'category_name') ?: null,
                'amount' => self::totals($items, $amountField)['expenses'],
            ])
            ->sortByDesc('amount')
            ->values();
    }

    private static function byCurrency($splits, $withCategories = false)
    {
        return $splits->groupBy('currency_id')
            ->map(fn($items) => [
                'currency_id' => fget($items->first(), 'currency_id'),
                'currency_code' => fget($items->first(), 'currency_code'),
                ...self::totals($items),
                ...($withCategories ? ['categories' => self::categories($items)->all()] : []),
            ])
            ->sortByDesc('expenses')
            ->values()
            ->all();
    }
}
