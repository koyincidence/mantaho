<?php

namespace App\Http\Controllers;

use App\Models\Ingredient;
use App\Models\Sale;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportController extends Controller
{
    /** Sales list -> CSV (opens directly in Excel). Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD */
    public function sales(Request $request): StreamedResponse
    {
        $query = Sale::with(['product', 'productSize', 'flavor'])->orderByDesc('sale_date')->orderByDesc('id');

        if ($request->filled('from')) {
            $query->whereDate('sale_date', '>=', $request->input('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('sale_date', '<=', $request->input('to'));
        }

        return $this->csv('mantaho-sales-' . now()->format('Y-m-d') . '.csv', function ($out) use ($query) {
            fputcsv($out, ['Date', 'Time', 'Product', 'Size', 'Flavor', 'Quantity (cups)', 'Loyalty card', 'Payment method', 'Total (PHP)']);

            $total = 0;
            $cups = 0;
            $query->chunk(500, function ($sales) use ($out, &$total, &$cups) {
                foreach ($sales as $sale) {
                    fputcsv($out, [
                        Carbon::parse($sale->sale_date)->format('Y-m-d'),
                        Carbon::parse($sale->sale_date)->format('h:i A'),
                        $sale->product->name ?? '(deleted product)',
                        ucfirst((string) ($sale->productSize->size ?? '-')),
                        $sale->flavor->name ?? '-',
                        $sale->quantity,
                        $sale->has_loyalty_card ? 'Yes' : 'No',
                        ucfirst((string) $sale->payment_method),
                        number_format((float) $sale->total_price, 2, '.', ''),
                    ]);
                    $total += (float) $sale->total_price;
                    $cups += (int) $sale->quantity;
                }
            });

            fputcsv($out, []);
            fputcsv($out, ['TOTAL', '', '', '', '', $cups, '', '', number_format($total, 2, '.', '')]);
        });
    }

    /** Income report (sales - expenses) for ?period=daily|weekly|monthly */
    public function report(Request $request): StreamedResponse
    {
        $period = $request->input('period', 'monthly');
        [$start, $end, $label] = match ($period) {
            'daily' => [now()->startOfDay(), now()->endOfDay(), now()->format('F j, Y')],
            'weekly' => [now()->startOfWeek(), now()->endOfWeek(), now()->startOfWeek()->format('M j') . ' - ' . now()->endOfWeek()->format('M j, Y')],
            default => [now()->startOfMonth(), now()->endOfMonth(), now()->format('F Y')],
        };

        $sales = Sale::with(['product', 'productSize', 'flavor'])
            ->whereBetween('sale_date', [$start->toDateString(), $end->toDateString()])
            ->orderBy('sale_date')->get();

        // Expenses: detect column names so this works with your existing table
        $expenses = collect();
        if (Schema::hasTable('expenses')) {
            $cols = Schema::getColumnListing('expenses');
            $dateCol = collect(['expense_date', 'date', 'created_at'])->first(fn ($c) => in_array($c, $cols));
            $amountCol = collect(['amount', 'total', 'cost', 'price'])->first(fn ($c) => in_array($c, $cols));
            if ($dateCol && $amountCol) {
                $expenses = DB::table('expenses')
                    ->whereBetween($dateCol, [$start->toDateString(), $end->toDateString() . ' 23:59:59'])
                    ->orderBy($dateCol)->get()
                    ->map(function ($row) use ($cols, $dateCol, $amountCol) {
                        $row = (array) $row;
                        return [
                            'date' => Carbon::parse($row[$dateCol])->format('Y-m-d'),
                            'name' => $row['description'] ?? $row['name'] ?? $row['title'] ?? '-',
                            'category' => $row['category'] ?? '-',
                            'amount' => (float) $row[$amountCol],
                        ];
                    });
            }
        }

        $gross = (float) $sales->sum('total_price');
        $spent = (float) $expenses->sum('amount');

        return $this->csv('mantaho-income-report-' . $period . '-' . now()->format('Y-m-d') . '.csv', function ($out) use ($label, $period, $sales, $expenses, $gross, $spent) {
            fputcsv($out, ['Mantaho Income Report']);
            fputcsv($out, ['Period', ucfirst($period) . ' (' . $label . ')']);
            fputcsv($out, []);
            fputcsv($out, ['Gross sales', number_format($gross, 2, '.', '')]);
            fputcsv($out, ['Total expenses', number_format($spent, 2, '.', '')]);
            fputcsv($out, ['Net kita', number_format($gross - $spent, 2, '.', '')]);
            fputcsv($out, []);

            fputcsv($out, ['SALES']);
            fputcsv($out, ['Date', 'Product', 'Size', 'Flavor', 'Cups', 'Payment', 'Total (PHP)']);
            foreach ($sales as $s) {
                fputcsv($out, [
                    Carbon::parse($s->sale_date)->format('Y-m-d'),
                    $s->product->name ?? '(deleted product)',
                    ucfirst((string) ($s->productSize->size ?? '-')),
                    $s->flavor->name ?? '-',
                    $s->quantity,
                    ucfirst((string) $s->payment_method),
                    number_format((float) $s->total_price, 2, '.', ''),
                ]);
            }
            fputcsv($out, []);

            fputcsv($out, ['EXPENSES']);
            fputcsv($out, ['Date', 'Category', 'Description', 'Amount (PHP)']);
            foreach ($expenses as $e) {
                fputcsv($out, [$e['date'], $e['category'], $e['name'], number_format($e['amount'], 2, '.', '')]);
            }
        });
    }

    /** Current inventory -> CSV */
    public function ingredients(): StreamedResponse
    {
        return $this->csv('mantaho-inventory-' . now()->format('Y-m-d') . '.csv', function ($out) {
            fputcsv($out, ['Ingredient', 'Unit', 'Current stock', 'Low stock threshold', 'Status']);
            foreach (Ingredient::orderBy('name')->get() as $i) {
                $status = $i->current_stock <= 0 ? 'Out of stock'
                    : ($i->current_stock <= $i->low_stock_threshold ? 'Low' : 'OK');
                fputcsv($out, [$i->name, $i->unit, $i->current_stock, $i->low_stock_threshold, $status]);
            }
        });
    }

    private function csv(string $filename, callable $writer): StreamedResponse
    {
        return response()->stream(function () use ($writer) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM so Excel reads it correctly
            $writer($out);
            fclose($out);
        }, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Cache-Control' => 'no-store',
        ]);
    }
}