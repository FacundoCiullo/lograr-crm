import { useMemo, useState } from "react";
import { CrmIcon } from "../ui/CrmIcon";
import { buildClientDocumentRecord, isValidHttpsUrl } from "../../database/clientDocuments";

// ============================================================================
// 1. CONSTANTES Y HELPERS DE LECTURA
// ============================================================================
const ZOOM_LEVELS = [1, 1.5, 2, 2.5];

function formatDocDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDisplayTitle(docItem, index) {
  if (docItem?.title) return docItem.title;
  const raw = docItem?.label || docItem?.name;
  if (raw) return String(raw).split(" — ")[0];
  return `Imagen ${index + 1}`;
}

function getDisplayDescription(docItem) {
  if (docItem?.description) return docItem.description;
  const raw = String(docItem?.label || "");
  const idx = raw.indexOf(" — ");
  return idx >= 0 ? raw.slice(idx + 3) : "";
}

function getSafeDocUrl(docItem) {
  const candidate = docItem?.url || docItem?.originalUrl || "";
  return isValidHttpsUrl(candidate) ? candidate : "";
}

// ============================================================================
// 2. COMPONENTE PESTAÑA DOCUMENTACIÓN (URL / DRIVE + ZOOM)
// ============================================================================
export function ProspectDocumentsTab({
  prospect,
  onUploadDocument,
  onDeleteDocument,
}) {
  const documents = useMemo(
    () => (Array.isArray(prospect?.documents) ? prospect.documents : []),
    [prospect?.documents]
  );

  const nextOrder = documents.length + 1;

  const [title, setTitle] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [description, setDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedbackError, setFeedbackError] = useState("");

  const [previewDoc, setPreviewDoc] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [imgError, setImgError] = useState(false);

  const openPreview = (docItem) => {
    setZoom(1);
    setImgError(false);
    setPreviewDoc(docItem);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prospect?.id) return;

    try {
      setSaving(true);
      setFeedbackError("");

      const record = buildClientDocumentRecord({
        prospectId: prospect.id,
        orderNumber: nextOrder,
        title: title.trim() || `Imagen ${nextOrder}`,
        description,
        url: urlInput,
      });

      await onUploadDocument?.(prospect.id, record);

      setTitle("");
      setUrlInput("");
      setDescription("");
    } catch (err) {
      setFeedbackError(err?.message || "No se pudo guardar el registro.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (docItem) => {
    const safeUrl = getSafeDocUrl(docItem);
    if (!safeUrl) {
      setFeedbackError("El enlace guardado no es válido o no usa HTTPS.");
      return;
    }

    const filename = `${(docItem?.title || "imagen").replace(/[^\w.-]+/g, "_")}.jpg`;

    try {
      const res = await fetch(safeUrl, { referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(safeUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleDelete = async (docItem) => {
    if (!prospect?.id || !docItem?.id) return;
    try {
      setDeletingId(docItem.id);
      setFeedbackError("");
      await onDeleteDocument?.(prospect.id, docItem);
      if (previewDoc?.id === docItem.id) {
        setPreviewDoc(null);
      }
    } catch (err) {
      setFeedbackError(err?.message || "No se pudo eliminar el registro.");
    } finally {
      setDeletingId(null);
    }
  };

  const previewUrl = previewDoc ? getSafeDocUrl(previewDoc) : "";

  return (
    <div className="space-y-4">
      {/* ====================================================================
          3. FORMULARIO: AGREGAR REGISTRO POR URL / GOOGLE DRIVE
          ==================================================================== */}
      <form
        onSubmit={handleSubmit}
        className="crm-surface space-y-3 rounded-2xl border p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="text-navy-ink text-xs font-bold tracking-wide uppercase">
              Registrar documentación (Imagen {nextOrder})
            </h4>
            <p className="text-text-muted text-[11px]">
              Pegá el enlace HTTPS de Google Drive o imagen (DNI, comprobante, póliza).
            </p>
          </div>
          <span className="crm-tabular border-border bg-bg-main text-text-muted rounded-full border px-2.5 py-0.5 text-[10px] font-semibold">
            {documents.length} {documents.length === 1 ? "registro" : "registros"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="crm-label-micro mb-1 block">Título</label>
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Imagen ${nextOrder} — DNI / Comprobante`}
              className="crm-input bg-bg-main w-full text-xs"
            />
          </div>

          <div>
            <label className="crm-label-micro mb-1 block">
              URL HTTPS o enlace de Google Drive
            </label>
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://drive.google.com/... o https://..."
              className="crm-input bg-bg-main w-full text-xs"
            />
          </div>
        </div>

        <div>
          <label className="crm-label-micro mb-1 block">Descripción</label>
          <textarea
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Comprobante de pago de póliza, frente de DNI..."
            className="crm-input bg-bg-main max-h-[160px] min-h-[60px] w-full resize-y overflow-x-hidden overflow-y-auto text-xs break-words whitespace-pre-wrap"
          />
        </div>

        {feedbackError && (
          <p className="crm-case-card case-urgent rounded-xl px-3 py-2 text-xs font-semibold">
            {feedbackError}
          </p>
        )}

        <div className="flex items-center justify-end pt-1">
          <button
            type="submit"
            disabled={saving || !urlInput.trim()}
            className="crm-btn-accent shrink-0 px-3.5 py-2 text-xs disabled:opacity-50"
          >
            <CrmIcon name="plus" className="h-3.5 w-3.5" />
            {saving ? "Guardando..." : "Guardar en ficha"}
          </button>
        </div>
      </form>

      {/* ====================================================================
          4. LISTADO EN RENGLÓN
          ==================================================================== */}
      {documents.length === 0 ? (
        <div className="text-text-muted border-border rounded-2xl border border-dashed p-6 text-center text-xs">
          Este prospecto todavía no tiene documentación registrada.
        </div>
      ) : (
        <div className="divide-border crm-surface divide-y overflow-hidden rounded-2xl border">
          {documents.map((docItem, idx) => {
            const docTitle = getDisplayTitle(docItem, idx);
            const docDesc = getDisplayDescription(docItem);
            const docUrl = getSafeDocUrl(docItem);
            const isDeleting = deletingId === docItem.id;

            return (
              <div
                key={docItem.id || `${docTitle}-${idx}`}
                className="hover:bg-bg-main/70 flex flex-col gap-2.5 px-4 py-3 transition sm:flex-row sm:items-center sm:justify-between"
              >
                <button
                  type="button"
                  onClick={() => openPreview(docItem)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="crm-tabular bg-navy-header rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white">
                      #{docItem?.order || idx + 1}
                    </span>
                    <span className="text-navy-ink truncate text-sm font-bold">
                      {docTitle}
                    </span>
                    {docItem?.source === "drive" && (
                      <span className="border-border bg-bg-main text-text-muted rounded-full border px-2 py-0.5 text-[10px] font-semibold">
                        Drive
                      </span>
                    )}
                    {docItem?.uploadedAt && (
                      <span className="text-text-muted text-[10px]">
                        {formatDocDate(docItem.uploadedAt)}
                      </span>
                    )}
                  </div>

                  {docDesc && (
                    <p className="text-text-muted mt-0.5 line-clamp-2 text-xs break-words">
                      {docDesc}
                    </p>
                  )}
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openPreview(docItem)}
                    disabled={!docUrl}
                    className="border-border text-navy-ink hover:bg-bg-card cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Ver / Zoom
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(docItem)}
                    disabled={!docUrl}
                    className="border-accent text-accent hover:bg-sky-50 cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-40"
                  >
                    Descargar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(docItem)}
                    disabled={isDeleting}
                    className="cursor-pointer rounded-xl border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    {isDeleting ? "..." : "Eliminar"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          5. MODAL CON ZOOM Y FALLBACK SEGURO
          ==================================================================== */}
      {previewDoc && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-[2px]"
        >
          <div className="bg-bg-card border-border flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border shadow-2xl">
            <div className="bg-navy-header flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-white">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-white">
                  {getDisplayTitle(previewDoc, 0)}
                </h3>
                {getDisplayDescription(previewDoc) && (
                  <p className="truncate text-xs text-sky-200">
                    {getDisplayDescription(previewDoc)}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {ZOOM_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setZoom(level)}
                    className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold transition ${
                      zoom === level
                        ? "text-navy-ink bg-white"
                        : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                    }`}
                  >
                    {Math.round(level * 100)}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleDownload(previewDoc)}
                  className="cursor-pointer rounded-lg border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Descargar
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar visor"
                >
                  <CrmIcon name="close" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="bg-bg-main min-h-0 flex-1 overflow-auto p-4">
              <div className="flex min-h-full items-center justify-center">
                {imgError || !previewUrl ? (
                  <div className="border-border bg-bg-card max-w-md space-y-3 rounded-2xl border p-6 text-center">
                    <p className="text-navy-ink text-sm font-bold">
                      No se pudo mostrar la imagen acá.
                    </p>
                    <p className="text-text-muted text-xs">
                      Si es de Google Drive, revisá que esté compartida con
                      acceso de lectura o abrila en una pestaña nueva.
                    </p>
                    {previewUrl && (
                      <a
                        href={previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="crm-btn-accent inline-flex px-4 py-2 text-xs"
                      >
                        Abrir enlace original
                      </a>
                    )}
                  </div>
                ) : (
                  <img
                    src={previewUrl}
                    alt={getDisplayTitle(previewDoc, 0)}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    style={{
                      transform: `scale(${zoom})`,
                      transformOrigin: "center top",
                    }}
                    className="max-h-[72vh] rounded-xl object-contain shadow-sm transition-transform duration-150"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
