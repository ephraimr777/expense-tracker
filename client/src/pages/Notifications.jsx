import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  CreditCard,
  Repeat,
  ShieldCheck,
  Trash2,
  Trophy,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import EmptyState from "../components/common/EmptyState";
import ErrorAlert from "../components/common/ErrorAlert";
import { CardSkeleton } from "../components/common/LoadingSkeleton";
import { extractErrorMessage } from "../services/api";
import { notificationService } from "../services/index";

const TYPE_META = {
  budget_exceeded: {
    icon: AlertCircle,
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    label: "Budget Exceeded",
  },
  budget_warning: {
    icon: AlertTriangle,
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    label: "Budget Warning",
  },
  goal_completed: {
    icon: Trophy,
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    label: "Goal Completed",
  },
  recurring_generated: {
    icon: Repeat,
    badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    label: "Recurring Entry",
  },
  subscription_renewal: {
    icon: CreditCard,
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    label: "Subscription Renewal",
  },
  challenge_completed: {
    icon: Trophy,
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    label: "Challenge Completed",
  },
  account_activity: {
    icon: ShieldCheck,
    badge: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300",
    label: "Account Activity",
  },
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await notificationService.list({ unreadOnly });
      setItems(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to fetch notifications."));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      await loadNotifications();
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to update notification."));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success("All notifications marked as read");
      await loadNotifications();
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to mark notifications read."));
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.remove(id);
      await loadNotifications();
      window.dispatchEvent(new Event("notifications:refresh"));
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to delete notification."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Notifications ({unreadCount} unread)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Budget warnings, goal milestones, recurring execution logs, and account activity
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-semibold ${
              unreadOnly
                ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            {unreadOnly ? "Showing Unread" : "Show All"}
          </button>

          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="btn px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
            >
              <CheckCheck className="w-4 h-4" />
              Mark All Read
            </button>
          ) : null}
        </div>
      </div>

      <ErrorAlert message={error} onRetry={loadNotifications} />

      {loading ? (
        <CardSkeleton count={3} />
      ) : !items.length ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Budget threshold alerts, goal completions, and recurring activity will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.account_activity;
            const Icon = meta.icon;
            return (
              <div
                key={n._id}
                className={`card flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !n.isRead ? "border-indigo-300 dark:border-indigo-700/80" : "opacity-85"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`p-2.5 rounded-xl shrink-0 ${meta.badge}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {n.title}
                      </h3>
                      {!n.isRead ? (
                        <span className="w-2 h-2 rounded-full bg-indigo-600" />
                      ) : null}
                      <span className="text-[11px] text-slate-400">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {n.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {!n.isRead ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Read
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleDelete(n._id)}
                    aria-label="Delete notification"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
