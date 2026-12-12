import { Bell, Globe, Moon, ShieldAlert, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/common/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { extractErrorMessage } from "../services/api";
import { userService } from "../services/index";

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [currency, setCurrency] = useState(user?.currency || "INR");
  const [dateFormat, setDateFormat] = useState(user?.dateFormat || "YYYY-MM-DD");
  const [prefs, setPrefs] = useState({
    budgetAlerts: user?.notificationPreferences?.budgetAlerts ?? true,
    goalAlerts: user?.notificationPreferences?.goalAlerts ?? true,
    recurringAlerts: user?.notificationPreferences?.recurringAlerts ?? true,
    emailNotifications: user?.notificationPreferences?.emailNotifications ?? false,
  });

  useEffect(() => {
    if (!user) return;
    setCurrency(user.currency || "INR");
    setDateFormat(user.dateFormat || "YYYY-MM-DD");
    setPrefs({
      budgetAlerts: user.notificationPreferences?.budgetAlerts ?? true,
      goalAlerts: user.notificationPreferences?.goalAlerts ?? true,
      recurringAlerts: user.notificationPreferences?.recurringAlerts ?? true,
      emailNotifications: user.notificationPreferences?.emailNotifications ?? false,
    });
  }, [user]);

  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile({
        currency,
        dateFormat,
        theme,
        notificationPreferences: prefs,
      });
      setUser(res.user);
      toast.success("Preferences saved");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to save preferences."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await userService.deleteAccount();
      await logout();
      toast.success("Your account and data have been permanently deleted.");
      navigate("/");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete account."));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure display currency, date formatting, theme, and alert preferences
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Regional & Formatting */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold">Currency &amp; Date Format</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="INR">INR (₹) — Indian Rupee</option>
                <option value="USD">USD ($) — US Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Date Format</label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-04-12)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (12/04/2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (04/12/2026)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Appearance */}
        <div className="card space-y-4">
          <h2 className="text-base font-bold">Appearance</h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-semibold transition ${
                theme === "light"
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Sun className="w-5 h-5 text-amber-500" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-semibold transition ${
                theme === "dark"
                  ? "border-indigo-500 bg-indigo-950/60 text-indigo-300"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              <Moon className="w-5 h-5 text-indigo-400" />
              Dark Mode
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="card space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Bell className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold">Notification Preferences</h2>
          </div>

          {[
            { key: "budgetAlerts", label: "Budget threshold & exceeded alerts (80% / 100%)" },
            { key: "goalAlerts", label: "Savings goal milestone & completion notifications" },
            { key: "recurringAlerts", label: "Recurring transaction auto-recording logs" },
            { key: "emailNotifications", label: "Optional email delivery when SMTP is configured" },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 cursor-pointer"
            >
              <span className="text-sm text-slate-700 dark:text-slate-200">
                {item.label}
              </span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="card border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-600 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">
              Delete Account &amp; All Data
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Permanently erases your profile, transactions, budgets, categories, goals, recurring subscriptions, challenges, and assistant history.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shrink-0"
        >
          Delete Account
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Permanently Delete Account?"
        message="This will permanently erase your account and every financial record stored in MongoDB. This action cannot be reversed."
        confirmLabel="Yes, Delete Everything"
        loading={deletingAccount}
      />
    </div>
  );
}
