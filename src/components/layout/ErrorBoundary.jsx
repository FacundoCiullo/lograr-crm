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
        <div className="bg-bg-main flex min-h-screen items-center justify-center p-6">
          <div className="crm-surface max-w-lg space-y-3 rounded-2xl border border-red-200 p-6 shadow-lg">
            <h2 className="text-priority-urgent">
              Error al renderizar la vista
            </h2>
            <pre className="bg-navy-header overflow-x-auto rounded-xl p-3 text-xs text-slate-100">
              {String(this.state.error?.message || this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                window.location.reload();
              }}
              className="crm-btn-accent px-4 py-2 text-xs"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
