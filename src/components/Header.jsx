export function Header({ title, query, onQueryChange }) {
  return (
    <header className="crm-surface flex flex-wrap items-center justify-between gap-4 border-b px-6 py-4">
      <h1 className="text-brand-ink text-lg font-semibold">{title}</h1>
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Buscar..."
        className="crm-input w-64"
      />
    </header>
  );
}
