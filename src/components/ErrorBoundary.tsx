import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends (React.Component as unknown as new (props: Props) => {
  props: Props;
  state: State;
  setState: (updater: Partial<State> | ((prevState: State) => Partial<State>)) => void;
}) {
  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  constructor(props: Props) {
    super(props);
    (this as any).state = {
      hasError: false,
      error: null,
    };
  }

  public componentDidCatch(error: Error, errorInfo: any) {
    console.error('AtTheMoney ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    window.location.hash = '';
    (this as any).setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    const state = (this as any).state as State;
    const props = (this as any).props as Props;

    if (state.hasError) {
      return (
        <div className="min-h-screen bg-[#05050a] text-white flex flex-col items-center justify-center p-6 font-mono selection:bg-neutral-800">
          <div className="max-w-md w-full bg-[#0a0a0f] border border-red-900/50 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-950/60 border border-red-800 flex items-center justify-center text-red-400 shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-pixel text-xs text-red-400 uppercase tracking-wider">
                  Terminal Exception
                </h2>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  The terminal encountered a momentary rendering issue.
                </p>
              </div>
            </div>

            {state.error && (
              <div className="p-3 bg-black/60 border border-neutral-800 rounded font-mono text-[11px] text-neutral-300 break-all max-h-32 overflow-y-auto">
                {state.error.message || 'Unknown runtime error'}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded font-pixel text-[10px] uppercase transition-colors cursor-pointer border border-neutral-700"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload Terminal
              </button>
              <button
                onClick={() => {
                  window.location.hash = '';
                  (this as any).setState({ hasError: false, error: null });
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-transparent hover:bg-neutral-900 text-neutral-400 hover:text-white rounded text-xs transition-colors cursor-pointer border border-neutral-800"
              >
                <Home className="w-3.5 h-3.5" />
                Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return props.children;
  }
}
