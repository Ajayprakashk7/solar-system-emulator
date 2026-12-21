'use client';

import { Component, type ReactNode, type ErrorInfo } from 'react';
import { ArrowUpRight, Orbit, RotateCcw } from 'lucide-react';
import { renderLogger } from '@/lib/logger';

// The controls and the canvas are one interaction surface. If WebGL fails,
// remove both so the navigation never obscures the recovery actions.
export class Scene3DErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    renderLogger.error('Unable to render the 3D scene', { error, componentStack: info.componentStack });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        className="h-[100dvh] overflow-y-auto bg-cover bg-center text-white"
        style={{
          backgroundImage: 'linear-gradient(#02040bc9, #020409f5), url(/images/background/dust.webp)',
        }}
      >
        <section
          className="mx-auto flex min-h-full max-w-lg flex-col items-center justify-center px-6 py-8 text-center"
          aria-labelledby="scene-error"
        >
          <Orbit size={40} strokeWidth={1.25} className="mb-5 text-[#ffac5f]" aria-hidden="true" />
          <h1 id="scene-error" className="text-3xl font-medium tracking-tight sm:text-4xl">
            The 3D view couldn’t start
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#c2c8d5]">
            Reload the scene to try again. If it still won’t open, check that your browser supports
            WebGL 2 and has hardware acceleration enabled.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 text-sm font-medium">
            <button
              onClick={() => window.location.reload()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#ff9d42] px-5 text-black hover:bg-[#ffc78d]"
            >
              <RotateCcw size={16} aria-hidden="true" />
              Reload scene
            </button>
            <a
              href="https://get.webgl.org/webgl2/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 px-5 hover:bg-white/10"
            >
              Check WebGL 2 <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    );
  }
}
