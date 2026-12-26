export function PipelineBoard({ items, onSelect }) {
  return (
    <section className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item)}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-[#1d4ed8]"
        >
          <p className="text-xs font-medium uppercase text-slate-500">{item.stage}</p>
          <h2 className="mt-1 font-semibold text-slate-900">{item.title}</h2>
        </button>
      ))}
    </section>
  );
}
