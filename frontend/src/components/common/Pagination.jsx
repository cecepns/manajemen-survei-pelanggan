import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppSelect } from "@/components/common/AppSelect";

const LIMIT_OPTIONS = [
  { value: 10, label: "10 / hal" },
  { value: 25, label: "25 / hal" },
  { value: 50, label: "50 / hal" },
  { value: 100, label: "100 / hal" },
];

export const Pagination = ({ page, limit, total, totalPages, onPageChange, onLimitChange }) => {
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }
    return pages;
  };

  const selectedLimit = LIMIT_OPTIONS.find((opt) => opt.value === limit) || LIMIT_OPTIONS[0];
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-slate-50/70">
      <div className="flex items-center gap-3 text-xs text-slate-600">
        <span>
          Menampilkan <strong className="text-slate-900">{from}-{to}</strong> dari{" "}
          <strong className="text-slate-900">{total}</strong> data
        </span>
        <div className="w-28">
          <AppSelect
            options={LIMIT_OPTIONS}
            value={selectedLimit}
            onChange={(opt) => onLimitChange?.(opt.value)}
            isSearchable={false}
            menuPlacement="top"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>

        {getPageNumbers().map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => onPageChange(num)}
            className={`min-w-[32px] h-8 px-2 text-xs font-medium rounded-lg border transition-colors ${
              num === page
                ? "bg-primary-700 border-primary-700 text-white"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
