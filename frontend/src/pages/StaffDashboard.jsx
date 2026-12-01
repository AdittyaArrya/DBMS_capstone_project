import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  ArrowLeftRight,
  AlertTriangle,
  IndianRupee,
  CheckCircle2,
  Plus,
  Upload,
  UserPlus,
  ArrowUpRight,
  BookCopy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import StatCard from '../components/StatCard';

export default function StaffDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch(() => toast.error('Failed to load dashboard summary'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-200/70" />
        ))}
      </div>
    );
  }

  const stats = data?.stats || {};
  const library = data?.library || {};
  const categories = data?.categoryBreakdown || [];
  const recentLoans = data?.recentLoans || [];
  const lowStockBooks = data?.lowStockBooks || [];
  const maxCatCount = Math.max(1, ...categories.map((c) => c.count));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-violet-950 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold">
              Library Code: {library.code || 'LIB'} • {library.city || 'Campus'}
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {library.name || 'Smart Library'} Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-indigo-200/90 max-w-2xl">
              Manage your book catalogue, bulk imports, registered members, and real-time book
              circulation from one central workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/books?action=add"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold transition shadow-lg shadow-indigo-950/40"
            >
              <Plus className="w-4 h-4" /> Add Book
            </Link>
            <Link
              to="/books?action=bulk"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-semibold transition"
            >
              <Upload className="w-4 h-4" /> Bulk Upload
            </Link>
            <Link
              to="/members?action=add"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-sm font-semibold transition"
            >
              <UserPlus className="w-4 h-4" /> Register Member
            </Link>
            <Link
              to="/circulation?action=issue"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition"
            >
              <ArrowLeftRight className="w-4 h-4" /> Issue Book
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard
          title="Total Book Titles"
          value={stats.totalBooks || 0}
          subtitle={`${stats.totalCopies || 0} total copies in library`}
          icon={BookOpen}
          tone="indigo"
        />
        <StatCard
          title="Available Inventory"
          value={stats.availableCopies || 0}
          subtitle={`${stats.issuedCopies || 0} copies currently checked out`}
          icon={BookCopy}
          tone="sky"
        />
        <StatCard
          title="Registered Members"
          value={stats.totalMembers || 0}
          subtitle={`${stats.activeMembers || 0} active library accounts`}
          icon={Users}
          tone="violet"
        />
        <StatCard
          title="Active Loans"
          value={stats.activeLoans || 0}
          subtitle={`${stats.returnedLoans || 0} total returned so far`}
          icon={ArrowLeftRight}
          tone="emerald"
        />
        <StatCard
          title="Overdue Books"
          value={stats.overdueLoans || 0}
          subtitle={stats.overdueLoans > 0 ? 'Requires follow-up' : 'All loans on schedule'}
          icon={AlertTriangle}
          tone="rose"
        />
        <StatCard
          title="Fines Overview"
          value={`₹${stats.pendingFines || 0}`}
          subtitle={`Pending • ₹${stats.totalFinesCollected || 0} collected`}
          icon={IndianRupee}
          tone="amber"
        />
      </div>

      {/* Charts & Alerts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Distribution */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Catalogue by Category</h2>
              <p className="text-xs text-slate-500">Top subjects stocked in your library</p>
            </div>
            <Link
              to="/books"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View Catalogue <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {categories.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No books added yet. Add books or use Bulk CSV Upload to populate your catalogue.
            </p>
          ) : (
            <div className="space-y-4">
              {categories.map((cat) => {
                const pct = Math.round((cat.count / maxCatCount) * 100);
                return (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-slate-700">{cat.category}</span>
                      <span className="text-slate-500">{cat.count} titles</span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Low / Out of Stock</h2>
          <p className="text-xs text-slate-500 mb-4">Books with 1 or fewer available copies</p>
          {lowStockBooks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
              <p className="text-sm font-semibold text-slate-700">Healthy Stock Levels</p>
              <p className="text-xs text-slate-400">All books have multiple copies available.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {lowStockBooks.map((b) => (
                <div
                  key={b._id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate">{b.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{b.author}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      b.availableCopies === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {b.availableCopies}/{b.totalCopies} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Circulation Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Circulation Activity</h2>
            <p className="text-xs text-slate-500">Latest issued and returned books</p>
          </div>
          <Link
            to="/circulation"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            Manage All <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Book</th>
                <th className="px-6 py-3">Member</th>
                <th className="px-6 py-3">Issue Date</th>
                <th className="px-6 py-3">Due Date</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLoans.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400 text-sm">
                    No circulation records yet.
                  </td>
                </tr>
              ) : (
                recentLoans.map((loan) => {
                  const isOverdue = loan.status === 'issued' && new Date(loan.dueDate) < new Date();
                  return (
                    <tr key={loan._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {loan.book?.title || 'Deleted Book'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {loan.member?.name || 'Member'}{' '}
                        <span className="text-xs font-mono text-slate-400">
                          ({loan.member?.memberCode})
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">
                        {new Date(loan.issueDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">
                        {new Date(loan.dueDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-3.5">
                        {loan.status === 'returned' ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                            Returned
                          </span>
                        ) : isOverdue ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                            Overdue
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                            Issued
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
