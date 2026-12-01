import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookMarked,
  AlertTriangle,
  CheckCircle2,
  IndianRupee,
  BookOpen,
  ArrowUpRight,
  Clock,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import StatCard from '../components/StatCard';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [issuingId, setIssuingId] = useState(null);

  const loadDashboard = () => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch(() => toast.error('Failed to load your dashboard'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickIssue = async (bookId) => {
    setIssuingId(bookId);
    try {
      const res = await api.post('/circulation/student-issue', { bookId });
      toast.success(res.data.message || 'Book issued successfully!');
      loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to issue book');
    } finally {
      setIssuingId(null);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-200/70" />
        ))}
      </div>
    );
  }

  const stats = data?.stats || {};
  const library = data?.library || {};
  const member = data?.member || {};
  const activeLoans = data?.activeLoanList || [];
  const recommended = data?.recommendedBooks || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-violet-800 text-white p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-indigo-100">
              <Building2 className="w-3.5 h-3.5" />
              <span>{library.name}</span>
              <span>•</span>
              <span className="font-mono">{member.memberCode || 'MEMBER'}</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold">
              Welcome {member.name || 'Reader'}!
            </h1>
            <p className="mt-1.5 text-sm text-indigo-100/90">
              You are connected to <strong>{library.name}</strong> ({library.city}). Browse{' '}
              {stats.availableBooksCount || 0} available books and issue them right away.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/books"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-900 hover:bg-indigo-50 text-sm font-bold shadow-lg transition"
            >
              <BookOpen className="w-4 h-4" /> Browse & Issue Books
            </Link>
            <Link
              to="/my-loans"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-sm font-semibold transition"
            >
              <BookMarked className="w-4 h-4" /> My Loans
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Currently Borrowed"
          value={`${stats.activeLoans || 0} / ${stats.maxBooksPerMember || 5}`}
          subtitle="Active books against your limit"
          icon={BookMarked}
          tone="indigo"
        />
        <StatCard
          title="Overdue Books"
          value={stats.overdueLoans || 0}
          subtitle={stats.overdueLoans > 0 ? 'Return soon to stop fines' : 'No overdue books'}
          icon={AlertTriangle}
          tone="rose"
        />
        <StatCard
          title="Books Returned"
          value={stats.returnedLoans || 0}
          subtitle="Completed borrowing history"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Fines"
          value={`₹${stats.totalFines || 0}`}
          subtitle={`₹${library.finePerDay || 5}/day after due date`}
          icon={IndianRupee}
          tone="amber"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Loans */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Active Loans</h2>
              <p className="text-xs text-slate-500">Keep an eye on upcoming due dates</p>
            </div>
            <Link
              to="/my-loans"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              See all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activeLoans.length === 0 ? (
            <div className="py-10 text-center">
              <BookMarked className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">No active loans right now</p>
              <p className="text-xs text-slate-400 mt-1">
                Head over to Browse Books to issue your next read.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeLoans.map((loan) => {
                const daysLeft = Math.ceil(
                  (new Date(loan.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                const overdue = daysLeft < 0;
                return (
                  <div
                    key={loan._id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {loan.book?.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{loan.book?.author}</p>
                      <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Due: {new Date(loan.dueDate).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                        overdue
                          ? 'bg-rose-100 text-rose-700'
                          : daysLeft <= 3
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {overdue ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Available Books in Selected Library */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Available in {library.name}</h2>
              <p className="text-xs text-slate-500">Ready for instant issue</p>
            </div>
            <Link
              to="/books"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Full Catalogue <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recommended.length === 0 ? (
            <p className="text-sm text-slate-400 py-10 text-center">
              No available books in this library yet.
            </p>
          ) : (
            <div className="space-y-3">
              {recommended.map((book) => (
                <div
                  key={book._id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{book.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {book.author} • <span className="text-indigo-600">{book.category}</span>
                    </p>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                      {book.availableCopies} copies available • Shelf {book.shelfLocation}
                    </p>
                  </div>
                  <button
                    onClick={() => handleQuickIssue(book._id)}
                    disabled={issuingId === book._id}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold shrink-0 transition"
                  >
                    {issuingId === book._id ? 'Issuing...' : 'Issue Book'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
