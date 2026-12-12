import { Camera, Database, KeyRound, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../services/api";
import { authService, userService } from "../services/index";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPass, setChangingPass] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await userService.updateProfile({ name: name.trim() });
      setUser(res.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await userService.uploadAvatar(file);
      setUser(res.user);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to upload avatar."));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    setChangingPass(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success("Password updated successfully");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update password."));
    } finally {
      setChangingPass(false);
    }
  };

  const handleLoadSample = async () => {
    setLoadingDemo(true);
    try {
      const res = await userService.loadDemoData();
      toast.success(res.message);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Unable to load sample dataset."));
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          User Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your identity, avatar, password security, and workspace sample data
        </p>
      </div>

      {/* Identity + Avatar */}
      <div className="card flex flex-col sm:flex-row items-start sm:items-center gap-6">
        <div className="relative shrink-0">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="w-20 h-20 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white text-2xl font-bold flex items-center justify-center">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
          )}
          <label className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md cursor-pointer hover:bg-slate-50">
            <Camera className="w-4 h-4 text-indigo-600" />
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
              disabled={uploadingAvatar}
            />
          </label>
        </div>

        <div className="flex-1 space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {user?.name}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email}</p>
          <p className="text-xs text-slate-400">
            Member since{" "}
            {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleProfileSave} className="card space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-bold">Personal Details</h3>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Email Address</label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60 text-sm opacity-70"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="btn px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>

        {/* Password Form */}
        <form onSubmit={handlePasswordChange} className="card space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-600" />
            <h3 className="text-base font-bold">Change Password</h3>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, currentPassword: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, newPassword: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, confirmPassword: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={changingPass}
            className="btn px-5 py-2.5 bg-slate-900 dark:bg-indigo-600 hover:opacity-90 text-white text-sm"
          >
            {changingPass ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* Sample Dataset Helper */}
      <div className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-bold">Populate Sample Financial Dataset</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only runs if your account has zero transactions; ideal for demonstrations and viva evaluations.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLoadSample}
          disabled={loadingDemo}
          className="px-4 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 shrink-0"
        >
          {loadingDemo ? "Loading..." : "Load Sample Data"}
        </button>
      </div>
    </div>
  );
}
