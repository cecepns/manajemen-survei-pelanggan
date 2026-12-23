import DatePicker from "react-datepicker";
import { Calendar, X } from "lucide-react";

export const AppDatePicker = ({
  selected,
  onChange,
  placeholder = "Pilih tanggal",
  minDate,
  maxDate,
  isClearable = true,
  className = "",
}) => {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none z-10" />
      <DatePicker
        selected={selected}
        onChange={onChange}
        minDate={minDate}
        maxDate={maxDate}
        dateFormat="dd MMM yyyy"
        placeholderText={placeholder}
        className="w-full h-10 pl-9 pr-8 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-600/15"
      />
      {isClearable && selected && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded"
          aria-label="Hapus tanggal"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
