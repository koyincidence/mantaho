<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class ExpenseController extends Controller
{
    public function index()
    {
        $today = now()->toDateString();
        $weekStart = now()->startOfWeek()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();

        $expenses = Expense::orderByDesc('expense_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Expense $e) => [
                'id' => $e->id,
                'description' => $e->description,
                'category' => $e->category ?? 'Others',
                'amount' => (float) $e->amount,
                'expense_date' => $e->expense_date?->format('Y-m-d'),
                'from_restock' => $e->ingredient_id !== null,
            ]);

        $monthTotal = (float) Expense::whereDate('expense_date', '>=', $monthStart)->sum('amount');

        $byCategory = Expense::selectRaw('category, SUM(amount) as total')
            ->whereDate('expense_date', '>=', $monthStart)
            ->groupBy('category')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'category' => $row->category ?? 'Others',
                'total' => (float) $row->total,
                'percent' => $monthTotal > 0 ? round(((float) $row->total / $monthTotal) * 100) : 0,
            ]);

        return Inertia::render('Expenses/Index', [
            'expenses' => $expenses,
            'categories' => Expense::CATEGORIES,
            'summary' => [
                'today' => (float) Expense::whereDate('expense_date', $today)->sum('amount'),
                'week' => (float) Expense::whereDate('expense_date', '>=', $weekStart)->sum('amount'),
                'month' => $monthTotal,
                'by_category' => $byCategory,
            ],
        ]);
    }

    public function store(Request $request)
    {
        Expense::create($this->validated($request));

        return redirect()->back()->with('success', 'Expense recorded successfully.');
    }

    public function update(Request $request, Expense $expense)
    {
        $expense->update($this->validated($request));

        return redirect()->back()->with('success', 'Expense updated.');
    }

    public function destroy(Expense $expense)
    {
        $expense->delete();

        return redirect()->back()->with('success', 'Expense deleted successfully.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'description' => 'required|string|max:255',
            'category' => ['required', Rule::in(Expense::CATEGORIES)],
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'expense_date' => 'required|date',
        ]);
    }
}