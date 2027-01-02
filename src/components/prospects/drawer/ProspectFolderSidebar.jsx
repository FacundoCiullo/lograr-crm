import { CrmIcon } from "../../ui/CrmIcon";
import { FOLDER_TABS } from "./prospectDrawerHelpers";

export function ProspectFolderSidebar({
  tab,
  onSelectTab,
  documentsCount,
  historyCount,
}) {
  return (
    <nav
      aria-label="Secciones de la carpeta del cliente"
      className="flex w-13 shrink-0 flex-col justify-start gap-1 pt-16 select-none sm:w-16"
    >
      {FOLDER_TABS.map((item) => {
        const isActive = tab === item.id;
        const countBadge =
          item.id === "documentation"
            ? documentsCount
            : item.id === "history"
              ? historyCount
              : null;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            title={item.label}
            className={`relative flex h-28 cursor-pointer flex-col items-center justify-center rounded-l-2xl border border-r-0 px-1.5 py-4 ${
              isActive
                ? "bg-bg-card text-navy-ink border-border z-20 -mr-px"
                : "border-slate-700/80 bg-slate-800 text-slate-300"
            }`}
          >
            <span className="flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${item.dot}`} />
              <CrmIcon name={item.icon} className="h-3.5 w-3.5" />
            </span>
            <span className="mt-1.5 text-[10px] font-extrabold tracking-wider">
              {item.short}
            </span>
            {countBadge !== null && (
              <span className="crm-tabular mt-1 text-[9px] font-semibold opacity-75">
                {countBadge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
