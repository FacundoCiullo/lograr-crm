import { Component } from "react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("CRM ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
          <div className="max-w-lg space-y-3 rounded-2xl border border-red-200 bg-white p-6 shadow-lg">
            <h2 className="text-base font-bold text-red-700">
              Error al renderizar la vista
            </h2>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">
              {String(this.state.error?.message || this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem("ln_crm_demo_state_v1");
                this.setState({ error: null });
                window.location.reload();
              }}
              className="cursor-pointer rounded-xl bg-[#0082c8] px-4 py-2 text-xs font-bold text-white"
            >
              Limpiar caché y recargar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
