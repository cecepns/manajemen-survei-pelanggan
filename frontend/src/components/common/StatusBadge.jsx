const VARIANT_MAP = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export const StatusBadge = ({ variant = "neutral", children }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border ${
      VARIANT_MAP[variant] || VARIANT_MAP.neutral
    }`}
  >
    {children}
  </span>
);
