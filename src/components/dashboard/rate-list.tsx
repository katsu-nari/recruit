export function RateList({ data }: { data: { name: string; total: number; hired: number; rate: number }[] }) {
  if (data.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">データがありません</p>;
  }
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.name}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">{item.name}</span>
            <span className="text-slate-400">
              {item.hired}/{item.total}件（{item.rate}%）
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(item.rate, 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CountList({ data }: { data: { name: string; count: number }[] }) {
  if (data.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">データがありません</p>;
  }
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.name}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">{item.name}</span>
            <span className="text-slate-400">{item.count}名</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
