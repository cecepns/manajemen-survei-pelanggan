export const LoadingSkeleton = ({ rows = 5 }) => (
  <div className="p-4 space-y-3 animate-pulse">
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="h-11 bg-slate-100 rounded-lg w-full" />
    ))}
  </div>
);
