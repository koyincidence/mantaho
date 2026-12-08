<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $report = $this->buildReport($request);

        return Inertia::render('Reports/Index', [
            'period' => $report['period'],
            'selectedDate' => $report['selectedDate'],
            'startDate' => $report['startDate'],
            'endDate' => $report['endDate'],
            'dateRangeLabel' => $report['dateRangeLabel'],
            'summary' => [
                'grossSales' => $report['grossSales'],
                'grossSalesChangeLabel' => $this->changeLabel($report['grossSales'], $report['prevGrossSales']),
                'totalExpenses' => $report['totalExpenses'],
                'netKita' => $report['netKita'],
                'netKitaChangeLabel' => $this->changeLabel($report['netKita'], $report['prevNetKita']),
            ],
            'chartData' => $report['chartData'],
            // Only "Taho sales" is tracked today; delivery fees / other income
            // aren't captured anywhere yet, so they're left out until that
            // data exists rather than shown as a fake 0%.
            'breakdown' => [
                [
                    'label' => 'Taho sales',
                    'sublabel' => number_format($report['cupsSold']).' cups',
                    'percent' => $report['grossSales'] > 0 ? 100 : 0,
                    'amount' => $report['grossSales'],
                ],
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $report = $this->buildReport($request);
        $filename = $report['period'] === 'custom'
            ? sprintf('mantaho-report-%s-to-%s.csv', $report['startDate'], $report['endDate'])
            : sprintf('mantaho-report-%s-%s.csv', $report['period'], $report['selectedDate']);

        return response()->streamDownload(function () use ($report) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM para tama ang bukas sa Excel

            fputcsv($out, ['Report', $report['period'] === 'custom' ? 'Custom range' : ucfirst($report['period'])]);
            fputcsv($out, ['Range', $report['dateRangeLabel']]);
            fputcsv($out, []);
            fputcsv($out, ['Gross sales', $report['grossSales']]);
            fputcsv($out, ['Total expenses', $report['totalExpenses']]);
            fputcsv($out, ['Net kita', $report['netKita']]);
            fputcsv($out, ['Cups sold', $report['cupsSold']]);
            fputcsv($out, []);
            fputcsv($out, [$report['period'] === 'daily' ? 'Hour' : 'Day', 'Sales']);

            foreach ($report['chartData'] as $row) {
                fputcsv($out, [$row['label'], $row['value']]);
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Kinukuha ang lahat ng numero para sa napiling period at petsa.
     * Gamit ng index at export para pareho ang lumalabas.
     *
     * @return array<string, mixed>
     */
    private function buildReport(Request $request): array
    {
        $period = $request->input('period', 'monthly');
        if (! in_array($period, ['daily', 'weekly', 'monthly', 'custom'], true)) {
            $period = 'monthly';
        }

        if ($period === 'custom') {
            [$start, $end, $dateRangeLabel] = $this->customRange($request);
            $anchor = $end->copy()->startOfDay();
        } else {
            $anchor = $this->anchorDate($request);
            [$start, $end, $dateRangeLabel] = $this->rangeFor($period, $anchor);
        }

        [$prevStart, $prevEnd] = $this->previousRangeFor($period, $start, $end);

        $grossSales = (float) Sale::whereBetween('sale_date', [$start, $end])->sum('total_price');
        $totalExpenses = (float) Expense::whereBetween('expense_date', [$start, $end])->sum('amount');

        $prevGrossSales = (float) Sale::whereBetween('sale_date', [$prevStart, $prevEnd])->sum('total_price');
        $prevExpenses = (float) Expense::whereBetween('expense_date', [$prevStart, $prevEnd])->sum('amount');

        return [
            'period' => $period,
            'selectedDate' => $anchor->toDateString(),
            'startDate' => $start->toDateString(),
            'endDate' => $end->toDateString(),
            'dateRangeLabel' => $dateRangeLabel,
            'grossSales' => $grossSales,
            'totalExpenses' => $totalExpenses,
            'netKita' => $grossSales - $totalExpenses,
            'prevGrossSales' => $prevGrossSales,
            'prevNetKita' => $prevGrossSales - $prevExpenses,
            'cupsSold' => (int) Sale::whereBetween('sale_date', [$start, $end])->sum('quantity'),
            'chartData' => $this->chartData($period, $start, $end),
        ];
    }

    /**
     * Ang petsang pinili sa calendar. Kapag wala o mali ang format, ngayon ang gagamitin.
     * Hindi puwedeng lampas sa ngayon.
     */
    private function anchorDate(Request $request): Carbon
    {
        $raw = (string) $request->input('date', '');

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $raw)) {
            try {
                $date = Carbon::createFromFormat('!Y-m-d', $raw);
            } catch (\Throwable) {
                $date = null;
            }

            if ($date instanceof Carbon) {
                return $date->gt(now()) ? now()->startOfDay() : $date;
            }
        }

        return now()->startOfDay();
    }

    /**
     * Custom range mula sa `from` at `to`. Kapag mali o wala, huling 7 araw.
     * Hindi puwedeng lampas sa ngayon, at pinakamahaba ay 366 na araw.
     *
     * @return array{0: Carbon, 1: Carbon, 2: string}
     */
    private function customRange(Request $request): array
    {
        $today = now()->startOfDay();

        $parse = function (string $key) use ($request): ?Carbon {
            $raw = (string) $request->input($key, '');
            if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $raw)) {
                return null;
            }

            try {
                return Carbon::createFromFormat('!Y-m-d', $raw);
            } catch (\Throwable) {
                return null;
            }
        };

        $from = $parse('from');
        $to = $parse('to');

        if (! $from || ! $to) {
            $to = $today->copy();
            $from = $today->copy()->subDays(6);
        }

        if ($to->gt($today)) {
            $to = $today->copy();
        }
        if ($from->gt($to)) {
            [$from, $to] = [$to->copy(), $from->copy()];
        }
        if ($from->diffInDays($to) > 365) {
            $from = $to->copy()->subDays(365);
        }

        $start = $from->copy()->startOfDay();
        $end = $to->copy()->endOfDay();

        if ($start->isSameDay($end)) {
            $label = $start->format('F j, Y');
        } elseif ($start->year === $end->year) {
            $label = $start->format('M j').' - '.$end->format('M j, Y');
        } else {
            $label = $start->format('M j, Y').' - '.$end->format('M j, Y');
        }

        return [$start, $end, $label];
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: string}
     */
    private function rangeFor(string $period, Carbon $anchor): array
    {
        return match ($period) {
            'daily' => [
                $anchor->copy()->startOfDay(),
                $anchor->copy()->endOfDay(),
                $anchor->format('F j, Y'),
            ],
            'weekly' => [
                $anchor->copy()->startOfWeek(),
                $anchor->copy()->endOfWeek(),
                $anchor->copy()->startOfWeek()->format('M j').' - '.$anchor->copy()->endOfWeek()->format('M j, Y'),
            ],
            default => [
                $anchor->copy()->startOfMonth(),
                $anchor->copy()->endOfMonth(),
                $anchor->copy()->startOfMonth()->format('M j').' - '.$anchor->copy()->endOfMonth()->format('j, Y'),
            ],
        };
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function previousRangeFor(string $period, Carbon $start, Carbon $end): array
    {
        return match ($period) {
            'daily' => [$start->copy()->subDay(), $end->copy()->subDay()],
            'weekly' => [$start->copy()->subWeek(), $end->copy()->subWeek()],
            // Parehong haba ng range, ang sunod-sunod na bago ito magsimula
            'custom' => [
                $start->copy()->subDays((int) $start->diffInDays($end->copy()->startOfDay()) + 1),
                $start->copy()->subSecond(),
            ],
            default => [$start->copy()->subMonthNoOverflow(), $start->copy()->subMonthNoOverflow()->endOfMonth()],
        };
    }

    private function changeLabel(float $current, float $previous): string
    {
        if ($previous <= 0) {
            return $current > 0 ? '↑ new activity' : 'No change vs last period';
        }

        $change = (($current - $previous) / $previous) * 100;
        $arrow = $change >= 0 ? '↑' : '↓';

        return sprintf('%s %s%% vs last period', $arrow, number_format(abs($change), 1));
    }

    /**
     * @return array<int, array{label: string, value: float}>
     */
    private function chartData(string $period, Carbon $start, Carbon $end): array
    {
        if ($period === 'daily') {
            // Group the day's sales by hour.
            $rows = Sale::selectRaw('HOUR(sale_date) as bucket, SUM(total_price) as total')
                ->whereBetween('sale_date', [$start, $end])
                ->groupBy('bucket')
                ->orderBy('bucket')
                ->get()
                ->keyBy('bucket');

            $data = [];
            foreach (range(6, 21) as $hour) { // 6am - 9pm business hours
                $data[] = [
                    'label' => Carbon::createFromTime($hour)->format('g A'),
                    'value' => (float) ($rows[$hour]->total ?? 0),
                ];
            }

            return $data;
        }

        // Weekly, monthly at custom ay naka-group sa bawat araw sa loob ng range.
        $rows = Sale::selectRaw('DATE(sale_date) as bucket, SUM(total_price) as total')
            ->whereBetween('sale_date', [$start, $end])
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->get()
            ->keyBy(fn ($row) => $row->bucket);

        $multiMonth = $period === 'custom' && ! $start->isSameMonth($end);

        $data = [];
        $cursor = $start->copy()->startOfDay();
        while ($cursor->lte($end)) {
            $key = $cursor->toDateString();
            $data[] = [
                'label' => $period === 'weekly'
                    ? $cursor->format('D')
                    : ($multiMonth ? $cursor->format('M j') : $cursor->format('j')),
                'value' => (float) ($rows[$key]->total ?? 0),
            ];
            $cursor->addDay();
        }

        return $data;
    }
}