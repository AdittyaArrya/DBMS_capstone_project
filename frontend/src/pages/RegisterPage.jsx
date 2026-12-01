import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  GraduationCap,
  ArrowRight,
  MailCheck,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole = searchParams.get('role') === 'staff' ? 'staff' : 'student';
  const initialLibraryId = searchParams.get('libraryId') || '';

  const [role, setRole] = useState(initialRole);
  const [libraries, setLibraries] = useState([]);
  const [loadingLibs, setLoadingLibs] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    // Customer fields
    libraryId: initialLibraryId,
    rollNumber: '',
    department: '',
    // Librarian fields
    libraryName: '',
    libraryCity: 'Gurugram, Haryana',
    libraryAddress: '',
    libraryDescription: '',
  });

  useEffect(() => {
    api
      .get('/libraries')
      .then(({ data }) => {
        const list = data.libraries || [];
        setLibraries(list);
        if (!initialLibraryId && list.length > 0) {
          setForm((prev) => ({ ...prev, libraryId: list[0]._id }));
        }
      })
      .catch(() => {})
      .finally(() => setLoadingLibs(false));
  }, [initialLibraryId]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (role === 'student' && !form.libraryId) {
      toast.error('Please select a library to join. If none exist yet, register as a Librarian first!');
      return;
    }
    if (role === 'staff' && !form.libraryName.trim()) {
      toast.error('Please enter your Library Name');
      return;
    }

    setSubmitting(true);
    try {
      const payload = { ...form, role };
      const data = await register(payload);
      if (data.emailSent) {
        toast.success('Account created successfully! Welcome email sent to your inbox.');
      } else {
        toast.success('Account created successfully! (Configure SMTP in .env to send live emails)');
      }
      navigate(role === 'staff' ? '/staff/dashboard' : '/student/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[360px] rounded-full bg-indigo-600/25 blur-[130px]" />

      <Link to="/" className="relative flex items-center gap-3 mb-7">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <BookOpen className="w-6 h-6 text-white" />
        </div>
        <span className="text-2xl font-extrabold text-white tracking-tight">SmartLibrary</span>
      </Link>

      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">Create Your Account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Choose whether you are setting up a library or joining an existing one.
          </p>
        </div>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-2 gap-3 p-1.5 rounded-2xl bg-slate-100">
          <button
            type="button"
            onClick={() => setRole('student')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition ${
              role === 'student'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Customer / Student</span>
          </button>
          <button
            type="button"
            onClick={() => setRole('staff')}
            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition ${
              role === 'staff'
                ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Librarian / Admin</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Basic Personal Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Vipin Tanwar"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password (min 6 chars) *
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Conditional Role-Specific Fields */}
          {role === 'student' ? (
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-4">
              <div>
                <label className="block text-xs font-bold text-indigo-900 uppercase tracking-wider mb-1.5">
                  Select Your Library *
                </label>
                {loadingLibs ? (
                  <p className="text-xs text-slate-500">Loading available libraries...</p>
                ) : libraries.length === 0 ? (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    No libraries have been registered yet. Switch to{' '}
                    <strong>Librarian / Admin</strong> above to create the first library, or run{' '}
                    <code>npm run seed</code> on the backend.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {libraries.map((lib) => {
                      const selected = form.libraryId === lib._id;
                      return (
                        <button
                          type="button"
                          key={lib._id}
                          onClick={() => setForm((p) => ({ ...p, libraryId: lib._id }))}
                          className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                            selected
                              ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/20'
                              : 'bg-white/70 border-slate-200 hover:border-indigo-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{lib.name}</p>
                            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-indigo-600">{lib.code}</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="w-3 h-3" /> {lib.city}
                              </span>
                              <span>•</span>
                              <span>{lib.bookCount} books</span>
                            </p>
                          </div>
                          {selected && <CheckCircle2 className="w-5 h-5 text-indigo-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Roll No. / Student ID (Optional)
                  </label>
                  <input
                    name="rollNumber"
                    value={form.rollNumber}
                    onChange={handleChange}
                    placeholder="e.g. 2501350071"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department / Course
                  </label>
                  <input
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    placeholder="e.g. B.Tech CSE"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-100 space-y-3">
              <p className="text-xs font-bold text-violet-900 uppercase tracking-wider">
                Setup Your Library Workspace
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Library Name *
                </label>
                <input
                  name="libraryName"
                  required={role === 'staff'}
                  value={form.libraryName}
                  onChange={handleChange}
                  placeholder="e.g. K.R. Mangalam Central Library"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    name="libraryCity"
                    value={form.libraryCity}
                    onChange={handleChange}
                    placeholder="Gurugram, Haryana"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Address
                  </label>
                  <input
                    name="libraryAddress"
                    value={form.libraryAddress}
                    onChange={handleChange}
                    placeholder="Campus / Street address"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Description
                </label>
                <input
                  name="libraryDescription"
                  value={form.libraryDescription}
                  onChange={handleChange}
                  placeholder="Academic & technical book library for students"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <MailCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              An account creation confirmation email will be triggered to your registered email
              address.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 transition"
          >
            {submitting
              ? 'Creating Account...'
              : role === 'staff'
              ? 'Create Library & Admin Account'
              : 'Create Account & Join Library'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
