// src/components/ui/FormField.jsx
export function FormField({
  id,
  label,
  hint,
  error,
  className = "",
  children,
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={id}
        className="text-sm font-medium tracking-tight text-slate-200"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-400">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}
