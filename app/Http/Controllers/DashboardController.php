<?php

namespace App\Http\Controllers;

use App\Models\ActivityNotification;
use App\Models\Expense;
use App\Models\Ingredient;
use App\Models\Sale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $isAdmin = $request->user()->isAdmin();

        $today = now()->toDateString();
        $weekStart = now()->startOfWeek()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();

        // Today's sales (nakikita rin ito ng staff sa Sales page)
        $todaySales = Sale::whereDate('sale_date', $today)->sum('total_price');

        // Low stock ingredients
        $lowStockIngredients = Ingredient::whereColumn('current_stock', '<=', 'low_stock_threshold')->get();

        // Recent activity: pag-add at pag-restock ng ingredients (huling 10)
        $activity = ActivityNotification::latest('created_at')
            ->take(10)
            ->get()
            ->map(fn (ActivityNotification $n) => [
                'id' => $n->id,
                'type' => $n->type,
                'message' => $n->message,
                'created_at' => $n->created_at,
            ]);

        // Staff: benta lang ngayon at low stock. Walang gastos, kita, week/month, o trend.
        if (! $isAdmin) {
            return Inertia::render('Dashboard', [
                'isAdmin' => false,
                'summary' => [
                    // Zero ang expenses at income dahil hindi ito ipinapakita sa staff
                    'today' => ['sales' => $todaySales, 'expenses' => 0, 'income' => 0],
                ],
                'lowStockIngredients' => $lowStockIngredients,
                'activity' => $activity,
                'salesTrend' => [],
            ]);
        }

        $todayExpenses = Expense::whereDate('expense_date', $today)->sum('amount');

        // Weekly summary
        $weekSales = Sale::whereDate('sale_date', '>=', $weekStart)->sum('total_price');
        $weekExpenses = Expense::whereDate('expense_date', '>=', $weekStart)->sum('amount');

        // Monthly summary
        $monthSales = Sale::whereDate('sale_date', '>=', $monthStart)->sum('total_price');
        $monthExpenses = Expense::whereDate('expense_date', '>=', $monthStart)->sum('amount');

        // Sales trend for the past 7 days (for a simple chart).
        // Group by DAY (DATE(sale_date)); kung sale_date ay datetime, hindi pwedeng
        // direktang i-group ang sale_date dahil bawat oras ay magiging hiwalay na row.
        $salesTrend = Sale::select(
                DB::raw('DATE(sale_date) as sale_date'),
                DB::raw('SUM(total_price) as total')
            )
            ->whereDate('sale_date', '>=', now()->subDays(6)->toDateString())
            ->groupBy(DB::raw('DATE(sale_date)'))
            ->orderBy(DB::raw('DATE(sale_date)'))
            ->get();

        return Inertia::render('Dashboard', [
            'isAdmin' => true,
            'summary' => [
                'today' => [
                    'sales' => $todaySales,
                    'expenses' => $todayExpenses,
                    'income' => $todaySales - $todayExpenses,
                ],
                'week' => [
                    'sales' => $weekSales,
                    'expenses' => $weekExpenses,
                    'income' => $weekSales - $weekExpenses,
                ],
                'month' => [
                    'sales' => $monthSales,
                    'expenses' => $monthExpenses,
                    'income' => $monthSales - $monthExpenses,
                ],
            ],
            'lowStockIngredients' => $lowStockIngredients,
            'activity' => $activity,
            'salesTrend' => $salesTrend,
        ]);
    }
}