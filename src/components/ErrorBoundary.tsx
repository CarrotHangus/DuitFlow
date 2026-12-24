import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application error caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--md-bg)] p-6">
          <div className="m3-card w-full max-w-md p-8 text-center">
            <h1 className="text-xl font-bold text-[var(--md-on-surface)]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
              Your financial data is safe. Refresh the view to continue where you left off.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="m3-btn-filled mt-6 inline-flex min-h-[44px] items-center justify-center px-6 py-2.5 text-sm font-bold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
