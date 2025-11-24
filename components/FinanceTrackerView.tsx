
import React, { useState, useEffect, useMemo } from 'react';
import type { Transaction, TransactionType } from '../types';

const FINANCE_STORAGE_KEY = 'muzamilpro96_finance_tracker';

const PlusIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
);

const TrashIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.067-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
);

const CATEGORIES = ['Salary', 'Food', 'Transport', 'Entertainment', 'Housing', 'Utilities', 'Shopping', 'Health', 'Education', 'Gift', 'Other'];

const FinanceTrackerView: React.FC = () => {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isFormVisible, setIsFormVisible] = useState(false);
    
    // Form state
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [type, setType] = useState<TransactionType>('expense');
    const [category, setCategory] = useState(CATEGORIES[1]);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(FINANCE_STORAGE_KEY);
            if (saved) {
                setTransactions(JSON.parse(saved));
            }
        } catch (e) {
            console.error("Failed to load transactions", e);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(transactions));
        } catch (e) {
            console.error("Failed to save transactions", e);
        }
    }, [transactions]);

    const { totalIncome, totalExpenses, balance } = useMemo(() => {
        const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        return {
            totalIncome: income,
            totalExpenses: expenses,
            balance: income - expenses,
        };
    }, [transactions]);

    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        if (!description || !amount) return;
        const newTransaction: Transaction = {
            id: new Date().toISOString(),
            description: description.trim(),
            amount: parseFloat(amount),
            type,
            category,
            date,
        };
        setTransactions(prev => [newTransaction, ...prev]);
        // Reset form
        setDescription('');
        setAmount('');
        setIsFormVisible(false);
    };

    const handleDeleteTransaction = (id: string) => {
        if(window.confirm('Are you sure you want to delete this transaction?')) {
            setTransactions(prev => prev.filter(t => t.id !== id));
        }
    };
    
    return (
        <div className="flex flex-col h-full gap-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div className="bg-green-500/20 p-4 rounded-lg">
                    <h3 className="text-sm text-green-300">Total Income</h3>
                    <p className="text-2xl font-bold text-white">Rs {totalIncome.toFixed(2)}</p>
                </div>
                <div className="bg-red-500/20 p-4 rounded-lg">
                    <h3 className="text-sm text-red-300">Total Expenses</h3>
                    <p className="text-2xl font-bold text-white">Rs {totalExpenses.toFixed(2)}</p>
                </div>
                <div className="bg-sky-500/20 p-4 rounded-lg">
                    <h3 className="text-sm text-sky-300">Balance</h3>
                    <p className={`text-2xl font-bold ${balance >= 0 ? 'text-white' : 'text-red-400'}`}>
                        Rs {balance.toFixed(2)}
                    </p>
                </div>
            </div>

            <button
                onClick={() => setIsFormVisible(prev => !prev)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover transition-all"
            >
                <PlusIcon className="w-5 h-5" />
                <span>{isFormVisible ? 'Cancel' : 'Add New Transaction'}</span>
            </button>

            {isFormVisible && (
                <form onSubmit={handleAddTransaction} className="bg-ai-dark-secondary p-4 rounded-lg space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setType('income')} className={`py-2 rounded-md ${type === 'income' ? 'bg-green-500 text-white' : 'bg-ai-dark-tertiary'}`}>Income</button>
                        <button type="button" onClick={() => setType('expense')} className={`py-2 rounded-md ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-ai-dark-tertiary'}`}>Expense</button>
                    </div>
                     <input
                        type="text" value={description} onChange={e => setDescription(e.target.value)}
                        placeholder="Description" required
                        className="w-full bg-ai-dark-tertiary p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-ai-accent"
                    />
                    <div className="flex gap-2">
                        <input
                            type="number" value={amount} onChange={e => setAmount(e.target.value)}
                            placeholder="Amount" required min="0.01" step="0.01"
                            className="w-1/2 bg-ai-dark-tertiary p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-ai-accent"
                        />
                         <select value={category} onChange={e => setCategory(e.target.value)} className="w-1/2 bg-ai-dark-tertiary p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-ai-accent">
                            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                    </div>
                    <input
                        type="date" value={date} onChange={e => setDate(e.target.value)}
                        required
                        className="w-full bg-ai-dark-tertiary p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-ai-accent"
                    />
                    <button type="submit" className="w-full py-2 bg-ai-accent text-white font-bold rounded-lg hover:bg-ai-accent-hover">
                        Save Transaction
                    </button>
                </form>
            )}

            <div className="flex-1 bg-ai-dark-secondary rounded-lg p-4 overflow-y-auto">
                <h3 className="text-lg font-semibold mb-2">Recent Transactions</h3>
                {transactions.length === 0 ? (
                    <p className="text-ai-text-secondary text-center mt-8">No transactions yet.</p>
                ) : (
                    <ul className="space-y-3">
                        {transactions.map(t => (
                            <li key={t.id} className={`flex items-center justify-between p-3 bg-ai-dark-tertiary rounded-md border-l-4 ${t.type === 'income' ? 'border-green-500' : 'border-red-500'}`}>
                                <div className="flex-1">
                                    <p className="font-semibold text-ai-text-primary">{t.description}</p>
                                    <p className="text-xs text-ai-text-secondary">{new Date(t.date).toLocaleDateString()} • {t.category}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                     <p className={`font-bold ${t.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                                        {t.type === 'income' ? '+' : '-'}Rs {t.amount.toFixed(2)}
                                    </p>
                                    <button onClick={() => handleDeleteTransaction(t.id)} className="text-ai-text-secondary hover:text-red-500">
                                        <TrashIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default FinanceTrackerView;
