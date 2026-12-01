import { useState, useEffect } from 'react';
import { Building2, User, Save, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function LibrarySettingsPage() {
  const { user, isStaff, updateLocalUser, refreshUser } = useAuth();

  const [libForm, setLibForm] = useState({
    name: '',
    city: '',
    address: '',
    phone: '',
    email: '',
    description: '',
    finePerDay: 5,
    maxBooksPerMember: 5,
    loanDurationDays: 14,
  });
  const [savingLib, setSavingLib] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    rollNumber: user?.member?.rollNumber || '',
    department: user?.member?.department || '',
    currentPassword: '',
    newPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user?.library) {
      setLibForm({
        name: user.library.name || '',
        city: user.library.city || '',
        address: user.library.address || '',
        phone: user.library.phone || '',
        email: user.library.email || '',
        description: user.library.description || '',
        finePerDay: user.library.finePerDay ?? 5,
        maxBooksPerMember: user.library.maxBooksPerMember ?? 5,
        loanDurationDays: user.library.loanDurationDays ?? 14,
      });
    }
  }, [user]);

  const handleSaveLibrary = async (e) => {
    e.preventDefault();
    setSavingLib(true);
    try {
      await api.put('/libraries/my', libForm);
      await refreshUser();
      toast.success('Library settings saved successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update library settings');
    } finally {
      setSavingLib(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateLocalUser(data.user);
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isStaff ? 'Library & Account Settings' : 'My Profile & Library Info'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isStaff
            ? 'Configure your library rules, circulation limits, and personal credentials.'
            : 'Review your joined library rules and keep your profile up to date.'}
        </p>
      </div>

      {/* Library Info / Settings Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isStaff ? 'Library Configuration' : 'Joined Library Details'}
            </h2>
            <p className="text-xs text-slate-500">
              Library Code: <span className="font-mono font-bold">{user?.library?.code}</span>
            </p>
          </div>
        </div>

        {isStaff ? (
          <form onSubmit={handleSaveLibrary} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Library Name *
                </label>
                <input
                  required
                  value={libForm.name}
                  onChange={(e) => setLibForm({ ...libForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input
                  value={libForm.city}
                  onChange={(e) => setLibForm({ ...libForm, city: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={libForm.address}
                  onChange={(e) => setLibForm({ ...libForm, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone
                </label>
                <input
                  value={libForm.phone}
                  onChange={(e) => setLibForm({ ...libForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <input
                  value={libForm.description}
                  onChange={(e) => setLibForm({ ...libForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Overdue Fine (₹ / day)
                </label>
                <input
                  type="number"
                  min={0}
                  value={libForm.finePerDay}
                  onChange={(e) => setLibForm({ ...libForm, finePerDay: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Max Books / User
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={libForm.maxBooksPerMember}
                    onChange={(e) =>
                      setLibForm({ ...libForm, maxBooksPerMember: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Loan Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={libForm.loanDurationDays}
                    onChange={(e) =>
                      setLibForm({ ...libForm, loanDurationDays: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingLib}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {savingLib ? 'Saving...' : 'Save Library Settings'}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Library Name</p>
              <p className="font-bold text-slate-900 mt-0.5">{libForm.name}</p>
              <p className="text-xs text-slate-500 mt-1">{libForm.city}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Borrowing Rules</p>
              <p className="font-bold text-slate-900 mt-0.5">
                Up to {libForm.maxBooksPerMember} books
              </p>
              <p className="text-xs text-slate-500 mt-1">{libForm.loanDurationDays} days loan term</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-500">Late Fine Rate</p>
              <p className="font-bold text-slate-900 mt-0.5">₹{libForm.finePerDay} / day</p>
              <p className="text-xs text-slate-500 mt-1">
                Member ID: {user?.member?.memberCode || '—'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Personal Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Personal Profile & Password</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {!isStaff && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Roll Number / Student ID
                  </label>
                  <input
                    value={profileForm.rollNumber}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, rollNumber: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    value={profileForm.department}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, department: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-600 flex items-center gap-1.5 mb-3">
              <Lock className="w-3.5 h-3.5" /> Change Password (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="password"
                placeholder="Current password"
                value={profileForm.currentPassword}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, currentPassword: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="password"
                placeholder="New password (min 6 chars)"
                value={profileForm.newPassword}
                onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Updating...' : 'Update Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
