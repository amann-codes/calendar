import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="page-mesh-bg flex min-h-screen items-center justify-center p-6">
      <div className="text-center max-w-md rounded-2xl border border-border/60 bg-card/80 backdrop-blur-xl px-8 py-10 shadow-lg">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-primary mb-3">
          Not found
        </p>
        <h1 className="font-display mb-2 text-5xl font-semibold tracking-tight text-foreground">404</h1>
        <p className="mb-6 text-muted-foreground leading-relaxed">
          This path does not exist. Head back to the calendar to keep planning.
        </p>
        <a
          href="/"
          className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition hover:opacity-90"
        >
          Back to home
        </a>
      </div>
    </div>
  );
};

export default NotFound;
