import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  Users,
  ArrowRight,
  Upload,
  MailCheck,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user, isStaff } = useAuth();
  const navigate = useNavigate();
  const [libraries, setLibraries] = useState([]);

  useEffect(() => {
    api
      .get('/libraries')
      .then(({ data }) => setLibraries(data.libraries || []))
      .catch(() => {});
  }, []);

  const dashboardPath = isStaff ? '/staff/dashboard' : '/student/dashboard';

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight block leading-none">
                SmartLibrary
              </span>
              <span className="text-[11px] text-indigo-300 font-medium">
                Book Circulation Platform
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#roles" className="hover:text-white transition">
              Librarian vs Customer
            </a>
            <a href="#libraries" className="hover:text-white transition">
              Active Libraries
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold shadow-lg shadow-indigo-600/30 transition"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-sm font-semibold shadow-lg shadow-indigo-600/30 transition"
                >
                  Create Account
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 sm:pt-24 sm:pb-32">
        {/* Ambient Glows */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-indigo-600/25 blur-[120px]" />
        <div className="pointer-events-none absolute top-40 right-0 w-[380px] h-[380px] rounded-full bg-violet-600/20 blur-[120px]" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Multi-Library MERN Platform • Bulk CSV Upload • Automated Email Alerts</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] max-w-4xl mx-auto">
            Run Your Entire Library Digitally —{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Smart, Fast & Centralized
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Librarians can register their library, bulk-upload book catalogues, manage members, and
            track every issue & return. Customers pick their library during sign up, browse live
            inventory, and issue books in one click.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register?role=staff"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-base shadow-xl shadow-indigo-600/30 transition"
            >
              <Building2 className="w-5 h-5" />
              Register as Librarian
            </Link>
            <Link
              to="/register?role=student"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-semibold text-base shadow-xl transition"
            >
              <BookOpen className="w-5 h-5" />
              Join a Library as Customer
            </Link>
          </div>

          {/* Quick Trust Strip */}
          <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { label: 'Active Libraries', value: libraries.length || '2+' },
              { label: 'Role Isolation', value: '100% Scoped' },
              { label: 'Book Onboarding', value: 'CSV / JSON Bulk' },
              { label: 'Email Alerts', value: 'Instant SMTP' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/5 border border-white/10 px-4 py-4 backdrop-blur-sm"
              >
                <p className="text-xl sm:text-2xl font-extrabold text-white">{stat.value}</p>
                <p className="text-xs text-slate-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="py-20 bg-slate-900/60 border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Everything a Modern Library Needs
            </h2>
            <p className="mt-3 text-slate-400">
              Engineered with MongoDB, Express.js, React.js, and Node.js for effortless daily book
              circulation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Layers,
                title: 'Multi-Library Tenant Isolation',
                desc: 'Each librarian owns an isolated workspace. Customers pick their library at signup and only view that library’s catalogue and loans.',
              },
              {
                icon: Upload,
                title: 'Bulk Book Upload (CSV / JSON)',
                desc: 'Upload hundreds of books in seconds with our built-in CSV template, automatic ISBN duplicate check, and row-by-row summary.',
              },
              {
                icon: MailCheck,
                title: 'Automated Welcome & Issue Emails',
                desc: 'Instant account creation confirmation emails on signup or admin member registration, plus book issue receipts with due dates.',
              },
              {
                icon: Users,
                title: 'In-Dashboard Member Registration',
                desc: 'If a customer cannot create an account themselves, librarians can register them directly from the Admin dashboard with auto credentials.',
              },
              {
                icon: Clock,
                title: 'Live Circulation & Fine Tracking',
                desc: 'Track active loans, overdue books, one-click returns, 7-day renewals, and automatic ₹/day late fine calculation.',
              },
              {
                icon: ShieldCheck,
                title: 'Role-Based JWT Security',
                desc: 'Strict backend authorization ensures students cannot access librarian routes while enjoying self-service browsing and borrowing.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-6 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-indigo-500/50 transition group"
                >
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mb-4 group-hover:bg-indigo-500 group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Role Comparison */}
      <section id="roles" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Librarian Card */}
            <div className="rounded-3xl bg-gradient-to-b from-indigo-950/80 to-slate-900 border border-indigo-500/30 p-8">
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                For Librarians / Admins
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Complete Library Control Center</h3>
              <p className="mt-2 text-sm text-slate-300">
                Launch your digital library in 30 seconds and manage books, members, and returns
                from one place.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Create your own Library workspace during signup',
                  'Add single books or Bulk Upload via CSV / JSON',
                  'Register customers directly from inside the Admin dashboard',
                  'Issue books, process returns, renew due dates & track fines',
                  'Real-time analytics, category breakdown & low-stock alerts',
                  'Customize fine/day, loan duration & max books limit',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/register?role=staff"
                className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold transition"
              >
                Create Librarian Account
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Customer / Student Card */}
            <div className="rounded-3xl bg-gradient-to-b from-emerald-950/60 to-slate-900 border border-emerald-500/30 p-8">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                For Customers / Students
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Self-Service Reading Portal</h3>
              <p className="mt-2 text-sm text-slate-300">
                Choose your library when creating an account and immediately access its entire
                catalogue.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-200">
                {[
                  'Select your preferred library during Sign Up',
                  'Receive instant welcome email & unique Member ID',
                  'Search & filter books available exclusively in your library',
                  'Issue available books directly with 1 click',
                  'Track active loans, due dates, overdue alerts & fine history',
                  'Manage your personal profile and password anytime',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/register?role=student"
                className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold transition"
              >
                Join a Library Now
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Active Libraries Directory */}
      {libraries.length > 0 && (
        <section id="libraries" className="py-20 bg-slate-900/50 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold">Active Libraries on Platform</h2>
                <p className="text-sm text-slate-400 mt-1">
                  Pick any library below to register as a member and start issuing books.
                </p>
              </div>
              <Link
                to="/register?role=student"
                className="text-sm font-semibold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
              >
                Join any library <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {libraries.map((lib) => (
                <div
                  key={lib._id}
                  className="rounded-2xl bg-slate-950 border border-white/10 p-6 flex flex-col justify-between hover:border-indigo-500/40 transition"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-indigo-500/15 text-indigo-300">
                        {lib.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="w-3.5 h-3.5" />
                        {lib.city || 'India'}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">{lib.name}</h3>
                    <p className="mt-2 text-xs text-slate-400 line-clamp-2">{lib.description}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs text-slate-300">
                      <span>
                        <strong className="text-white">{lib.bookCount}</strong> Books
                      </span>
                      <span>
                        <strong className="text-white">{lib.memberCount}</strong> Members
                      </span>
                    </div>
                    <button
                      onClick={() => navigate(`/register?role=student&libraryId=${lib._id}`)}
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1"
                    >
                      Join <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-white/10 py-10 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          <p className="font-semibold text-slate-300">
            Smart Library and Book Circulation Management System
          </p>
          <p className="mt-1">
            DBMS Capstone Project • Built with MongoDB, Express.js, React.js & Node.js
          </p>
        </div>
      </footer>
    </div>
  );
}
