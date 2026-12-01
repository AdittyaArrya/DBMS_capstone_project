import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  ArrowLeftRight,
  RotateCcw,
  CalendarPlus,
  IndianRupee,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import Modal from '../components/Modal';

export default function CirculationPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Issue Book Modal State
  const [issueOpen, setIssueOpen] = useState(false);
  const [availableBooks, setAvailableBooks] = useState([]);
  const [activeMembers, setActiveMembers] = useState([]);
  const [issueForm, setIssueForm] = useState({
    bookId: '',
    memberId: '',
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: '',
  });
  const [issuing, setIssuing] = useState(false);

  const fetchLoans = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/circulation/loans', {
        params: {
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: search || undefined,
        },
      });
      setLoans(data.loans || []);
    } catch {
      toast.error('Failed to load circulation records');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchLoans(), 200);
    return () => clearTimeout(timer);
  }, [fetchLoans]);

  const openIssueModal = useCallback(async () => {
    setIssueOpen(true);
    try {
      const [booksRes, memRes] = await Promise.all([
        api.get('/books', { params: { availability: 'available' } }),
        api.get('/members', { params: { status: 'active' } }),
      ]);
      const bList = booksRes.data.books || [];
      const mList = memRes.data.members || [];
      setAvailableBooks(bList);
      setActiveMembers(mList);
      setIssueForm((prev) => ({
        ...prev,
        bookId: bList[0]?._id || '',
        memberId: mList[0]?._id || '',
      }));
    } catch {
      toast.error('Could not load available books/members');
    }
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'issue') {
      openIssueModal();
      setSearchParams({});
    }
  }, [searchParams, openIssueModal, setSearchParams]);

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    setIssuing(true);
    try {
      const { data } = await api.post('/circulation/issue', issueForm);
      toast.success(data.message || 'Book issued successfully');
      setIssueOpen(false);
      fetchLoans();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to issue book');
    } finally {
      setIssuing(false);
    }
  };

  const handleReturn = async (loanId) => {
    try {
      const { data } = await api.put(`/circulation/return/${loanId}`);
      toast.success(data.message || 'Book returned');
      fetchLoans();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Return failed');
    }
  };

  const handleRenew = async (loanId) => {
    try {
      const { data } = await api.put(`/circulation/renew/${loanId}`, { days: 7 });
      toast.success(data.message || 'Loan renewed (+7 days)');
      fetchLoans();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Renewal failed');
    }
  };

  const handlePayFine = async (loanId) => {
    try {
      await api.put(`/circulation/pay-fine/${loanId}`);
      toast.success('Fine marked as paid');
      fetchLoans();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update fine');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Book Circulation</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Issue books to members, process returns, renew due dates, and collect overdue fines.
          </p>
        </div>

        <button
          onClick={openIssueModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          Issue a Book
        </button>
      </div>

      {/* Filter Tabs + Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: 'All Records' },
            { key: 'issued', label: 'Currently Issued' },
            { key: 'overdue', label: 'Overdue' },
            { key: 'returned', label: 'Returned' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                statusFilter === tab.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search book, ISBN, member..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Circulation Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Book</th>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-5 py-3.5">Issue / Due Date</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Fine</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Loading circulation records...
                  </td>
                </tr>
              ) : loans.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <ArrowLeftRight className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No circulation records</p>
                  </td>
                </tr>
              ) : (
                loans.map((loan) => (
                  <tr key={loan._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{loan.book?.title || 'Deleted Book'}</p>
                      <p className="text-xs text-slate-500 font-mono">{loan.book?.isbn}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{loan.member?.name || 'Member'}</p>
                      <p className="text-xs text-slate-500 font-mono">{loan.member?.memberCode}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <p>Issued: {new Date(loan.issueDate).toLocaleDateString('en-IN')}</p>
                      <p className={loan.isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                        Due: {new Date(loan.dueDate).toLocaleDateString('en-IN')}
                      </p>
                      {loan.returnDate && (
                        <p className="text-emerald-600">
                          Returned: {new Date(loan.returnDate).toLocaleDateString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {loan.status === 'returned' ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700">
                          Returned
                        </span>
                      ) : loan.isOverdue ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700">
                          Overdue ({loan.overdueDays}d)
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                          Issued
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold">
                      {loan.computedFine > 0 ? (
                        <span
                          className={
                            loan.finePaid ? 'text-emerald-600 line-through' : 'text-rose-600'
                          }
                        >
                          ₹{loan.computedFine}
                        </span>
                      ) : (
                        <span className="text-slate-400">₹0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {loan.status === 'issued' && (
                          <>
                            <button
                              onClick={() => handleReturn(loan._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Return
                            </button>
                            <button
                              onClick={() => handleRenew(loan._id)}
                              title="Extend due date by 7 days"
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition"
                            >
                              <CalendarPlus className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {loan.status === 'returned' && loan.computedFine > 0 && !loan.finePaid && (
                          <button
                            onClick={() => handlePayFine(loan._id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition"
                          >
                            <IndianRupee className="w-3.5 h-3.5" /> Mark Paid
                          </button>
                        )}
                        {loan.status === 'returned' && (loan.computedFine === 0 || loan.finePaid) && (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold">
                            <CheckCircle2 className="w-4 h-4" /> Closed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue Book Modal */}
      <Modal
        isOpen={issueOpen}
        onClose={() => setIssueOpen(false)}
        title="Issue a Book"
        subtitle="Select an available book and an active member of your library."
      >
        <form onSubmit={handleIssueSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Book (Available) *
            </label>
            <select
              required
              value={issueForm.bookId}
              onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {availableBooks.length === 0 ? (
                <option value="">No available books in stock</option>
              ) : (
                availableBooks.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.title} — ({b.availableCopies} available)
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Active Member *
            </label>
            <select
              required
              value={issueForm.memberId}
              onChange={(e) => setIssueForm({ ...issueForm, memberId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {activeMembers.length === 0 ? (
                <option value="">No active members found</option>
              ) : (
                activeMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.memberCode}) — {m.email}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date *</label>
            <input
              type="date"
              required
              value={issueForm.dueDate}
              onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes (Optional)
            </label>
            <input
              value={issueForm.notes}
              onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
              placeholder="e.g. Semester exam reference"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIssueOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={issuing || !issueForm.bookId || !issueForm.memberId}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {issuing ? 'Issuing...' : 'Confirm Issue'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
