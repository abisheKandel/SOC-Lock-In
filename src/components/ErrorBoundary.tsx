import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI Error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center px-6">
          <div className="max-w-lg w-full bg-white border border-[#DDE2EA] rounded-xl p-8">
            <h1 className="text-xl font-semibold text-[#111827]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#4E5D70] leading-relaxed">
              Your saved cards and logs are safe in Firestore. Reload the page to recover your
              session.
            </p>
            <div className="mt-4 p-3 rounded-lg bg-[#EFF2F6] text-xs font-mono text-[#111827] break-words">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
