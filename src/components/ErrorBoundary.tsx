import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading this section.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) friendly = parsed.error;
      } catch {
        friendly = this.state.message;
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#171513] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-[#E5DFD3] bg-white p-8 text-center">
            <h1 className="font-display text-3xl mb-3">Trinetra Trends</h1>
            <p className="text-sm text-[#645D54] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#6E1D27] text-white text-sm font-medium hover:bg-[#58161E] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
