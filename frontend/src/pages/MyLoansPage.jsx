import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookMarked, Clock, AlertTriangle, CheckCircle2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function MyLoansPage() {
  const [loans, setLoans] = useState([]);
  const [finePerDay, setFinePerDay] = useState(5);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/circulation/my-loans')
      .then(({ data }) => {
        setLoans(data.loans || []);
        setFinePerDay(data.finePerDay || 5);
      })
      .catch(() => toast.error('Failed to load your loan history'))
      .finally(() => setLoading(false));
  }, []);

  const filteredLoans = loans.filter((l) => {
    if (filter === 'issued') return l.status === 'issued';
    if (filter === 'overdue') return l.isOverdue;
    if (filter === 'returned') return l.status === 'returned';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Loans & Fines</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your active borrowed books, due dates, return history, and any overdue charges (₹
            {finePerDay}/day).
          </p>
        </div>

        <Link
          to="/books"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition"
        >
          <BookOpen className="w-4 h-4" /> Browse & Issue Books
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${loans.length})` },
          {
            key: 'issued',
            label: `Currently Issued (${loans.filter((l) => l.status === 'issued').length})`,
          },
          { key: 'overdue', label: `Overdue (${loans.filter((l) => l.isOverdue).length})` },
          {
            key: 'returned',
            label: `Returned (${loans.filter((l) => l.status === 'returned').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              filter === tab.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loans List */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <BookMarked className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No loan records here</h3>
          <p className="text-sm text-slate-500 mt-1">
            Visit the Book Catalogue to issue an available book from your library.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLoans.map((loan) => (
            <div
              key={loan._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                    {loan.book?.category || 'Book'}
                  </span>
                  {loan.status === 'returned' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Returned
                    </span>
                  ) : loan.isOverdue ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold">
                      <AlertTriangle className="w-3 h-3" /> Overdue by {loan.overdueDays} day(s)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
                      <Clock className="w-3 h-3" /> Currently Issued
                    </span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-extrabold text-slate-900">
                  {loan.book?.title || 'Book'}
                </h3>
                <p className="text-xs text-slate-500">
                  {loan.book?.author} • ISBN: <span className="font-mono">{loan.book?.isbn}</span>
                </p>

                <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span>Issued: {new Date(loan.issueDate).toLocaleDateString('en-IN')}</span>
                  <span className={loan.isOverdue ? 'text-rose-600 font-bold' : ''}>
                    Due: {new Date(loan.dueDate).toLocaleDateString('en-IN')}
                  </span>
                  {loan.returnDate && (
                    <span className="text-emerald-600 font-semibold">
                      Returned: {new Date(loan.returnDate).toLocaleDateString('en-IN')}
                    </span>
                  )}
                </div>
              </div>

              <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                <p className="text-[11px] uppercase font-semibold text-slate-400">Fine Amount</p>
                <p
                  className={`text-xl font-extrabold ${
                    loan.computedFine > 0 && !loan.finePaid ? 'text-rose-600' : 'text-slate-800'
                  }`}
                >
                  ₹{loan.computedFine || 0}
                </p>
                {loan.status === 'issued' && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Return at library counter to close loan
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
