import { Component } from "react";

/**
 * Top-level React ErrorBoundary preventing unhandled runtime errors
 * from white-screening client invitations or host dashboards.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Unhandled UI error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#F7F6F2] text-stone-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-stone-200 p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-800 flex items-center justify-center mx-auto font-serif text-xl">
              !
            </div>
            <h1 className="text-2xl font-serif text-stone-950">
              Бетті жүктеу кезінде қате шықты
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Бетті қайта жүктеп көріңіз немесе басты бетке оралыңыз.
              <br />
              Произошла ошибка при загрузке страницы. Попробуйте обновить её.
            </p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 transition-colors"
              >
                Қайта жүктеу
              </button>
              <a
                href="/"
                className="rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-stone-800 hover:bg-stone-100 transition-colors"
              >
                MyShaqyru.kz
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
