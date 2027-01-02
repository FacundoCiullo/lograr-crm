export function PipelineBoard({ items, onSelect }) {
  return (
    <section className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item)}
          className="crm-surface hover:border-primary-hover rounded-xl border p-4 text-left shadow-sm transition"
        >
          <p className="text-text-muted text-xs font-medium uppercase">{item.stage}</p>
          <h2 className="text-text-main mt-1 font-semibold">{item.title}</h2>
        </button>
      ))}
    </section>
  );
}
