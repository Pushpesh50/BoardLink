import { useCallback, useEffect, useMemo, useState } from "react";
import { parseClientEnv } from "./config/env.js";
import { fetchApiHealth } from "./utils/health.js";

const INITIALIZATION_MODULES = [
  { name: "Frontend", detail: "React 18 + Vite + Tailwind CSS" },
  { name: "Backend API", detail: "Express skeleton with CORS & Helmet headers" },
  { name: "Database", detail: "MongoDB connection via Mongoose" },
  { name: "Tooling & QA", detail: "Docker Compose, ESLint security rules, unit tests" },
];

export default function App() {
  const clientConfig = useMemo(() => parseClientEnv(), []);
  const [health, setHealth] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const checkHealth = useCallback(
    async (signal) => {
      setIsLoading(true);
      setErrorMessage("");
      try {
        const result = await fetchApiHealth({
          apiBaseUrl: clientConfig.apiBaseUrl,
          signal,
        });
        setHealth(result);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setHealth(null);
        setErrorMessage(
          error instanceof Error ? error.message : "Unable to reach BoardLink API"
        );
      } finally {
        setIsLoading(false);
      }
    },
    [clientConfig.apiBaseUrl]
  );

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const apiConnected = Boolean(health && health.status === "ok");

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="border-b border-border bg-surface">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <svg
              aria-hidden="true"
              className="h-7 w-7 text-accent"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span className="text-lg font-semibold tracking-tight">{clientConfig.appName}</span>
          </div>
          <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted">
            Dev Skeleton
          </span>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10"
      >
        <section className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            {clientConfig.appName} Development Environment
          </h1>
          <p className="text-base text-muted">
            Repository baseline with React 18, Tailwind CSS, Express API skeleton, MongoDB
            connectivity, and security controls.
          </p>
        </section>

        <section
          aria-labelledby="api-health-heading"
          className="rounded-xl border border-border bg-surface p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 id="api-health-heading" className="text-lg font-semibold">
                API &amp; Database Connectivity
              </h2>
              <p className="text-sm text-muted">
                Target endpoint: <code>{clientConfig.apiBaseUrl}/health</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void checkHealth()}
              disabled={isLoading}
              className="min-h-10 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Checking..." : "Refresh status"}
            </button>
          </div>

          <div className="mt-4">
            {isLoading && !health && !errorMessage ? (
              <div className="flex items-center gap-3 text-sm text-muted">
                <progress aria-label="Checking API connectivity" className="h-2 w-28" />
                <span>Querying Express health endpoint...</span>
              </div>
            ) : null}

            {errorMessage ? (
              <p
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                API unreachable: {errorMessage}
              </p>
            ) : null}

            {health ? (
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    API Status
                  </dt>
                  <dd className="mt-1 text-base font-semibold">
                    {apiConnected ? "Healthy (OK)" : health.status}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    MongoDB State
                  </dt>
                  <dd className="mt-1 text-base font-semibold capitalize">
                    {health.databaseStatus}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Environment
                  </dt>
                  <dd className="mt-1 text-base font-semibold capitalize">
                    {health.environment}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    API Uptime
                  </dt>
                  <dd className="mt-1 text-base font-semibold">{health.uptimeLabel}</dd>
                </div>
              </dl>
            ) : null}
          </div>
        </section>

        <section
          aria-labelledby="stack-heading"
          className="rounded-xl border border-border bg-surface p-6 shadow-sm"
        >
          <h2 id="stack-heading" className="text-lg font-semibold">
            Initialized Stack Modules
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INITIALIZATION_MODULES.map((item) => (
              <li key={item.name} className="rounded-lg border border-border p-4">
                <h3 className="text-sm font-semibold">{item.name}</h3>
                <p className="mt-1 text-sm text-muted">{item.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-4 text-center text-xs text-muted">
        {clientConfig.appName} &mdash; Initial Repository Architecture
      </footer>
    </div>
  );
}
