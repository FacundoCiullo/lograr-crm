export function Header({ title, query, onQueryChange }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
      <h1 className="text-lg font-semibold text-[#0f2942]">{title}</h1>
      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Buscar..."
        className="w-64 rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-[#1d4ed8]"
      />
    </header>
  );
}