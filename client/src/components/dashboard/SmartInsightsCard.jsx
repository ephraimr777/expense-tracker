import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
} from "lucide-react";

const STYLE_MAP = {
  positive: {
    icon: CheckCircle2,
    wrap: "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    icon: AlertTriangle,
    wrap: "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  danger: {
    icon: AlertCircle,
    wrap: "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  info: {
    icon: Info,
    wrap: "bg-indigo-50/80 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-900/50",
    iconColor: "text-indigo-600 dark:text-indigo-400",
  },
};

export default function SmartInsightsCard({ insights = [] }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Smart Financial Insights
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automated recommendations generated from your live financial records
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {insights.map((item) => {
          const style = STYLE_MAP[item.severity] || STYLE_MAP.info;
          const Icon = style.icon;
          return (
            <div
              key={item.id}
              className={`p-4 rounded-xl border ${style.wrap} flex items-start gap-3`}
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} />
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
