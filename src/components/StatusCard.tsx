import type { ApiState, HealthResponse, ProjectResponse } from "../api";

interface StatusCardProps {
  health: HealthResponse | null;
  project: ProjectResponse | null;
  loading: boolean;
  error: string | null;
  apiState: ApiState;
  onRetry: () => void;
}

const SPLIT_FILLS = ["split-bar__fill--0", "split-bar__fill--1", "split-bar__fill--2"];

function formatCheckedAt(timestamp: string | undefined): string {
  if (!timestamp) {
    return "";
  }
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function StatusSkeleton() {
  return (
    <div className="status-skeleton" role="status" aria-label="Loading project snapshot">
      <div className="skeleton-grid">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="skeleton-line skeleton-line--wide" />
      <div className="skeleton-line" />
      <div className="skeleton-line skeleton-line--short" />
    </div>
  );
}

export default function StatusCard({
  health,
  project,
  loading,
  error,
  apiState,
  onRetry,
}: StatusCardProps) {
  const state: ApiState = loading ? "checking" : error ? "offline" : apiState;
  const pillLabel = loading ? "Loading" : error ? "Offline" : "Live";
  const checkedAt = formatCheckedAt(health?.timestamp);
  const metaText = health
    ? `API v${health.version}${checkedAt ? ` · Checked at ${checkedAt}` : ""}`
    : (project?.tagline ?? "Connecting to the FastAPI backend…");

  return (
    <section className="status-card" aria-labelledby="snapshot-title" aria-busy={loading}>
      <header className="status-card__header">
        <div>
          <p className="card-kicker">Live project snapshot</p>
          <h3 id="snapshot-title">{project?.title ?? "Hard Hat Detection"}</h3>
          <p className="status-card__meta">{metaText}</p>
        </div>
        <span className={`live-pill live-pill--${state}`}>
          <span className="live-pill__dot" aria-hidden="true" />
          {pillLabel}
        </span>
      </header>

      {loading && <StatusSkeleton />}

      {!loading && error && (
        <div className="status-error" role="alert">
          <span className="status-error__icon" aria-hidden="true">
            !
          </span>
          <h4>Snapshot unavailable</h4>
          <p>{error}</p>
          <button type="button" className="btn btn--dark" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && project && (
        <>
          <div className="stat-grid">
            <div className="stat">
              <span className="stat__label">Labelled images</span>
              <strong>{project.total_images.toLocaleString("en-US")}</strong>
              <span className="stat__hint">train · val · test</span>
            </div>
            <div className="stat">
              <span className="stat__label">Safety classes</span>
              <strong>{project.classes.length}</strong>
              <span className="stat__hint">{project.classes.map((item) => item.key).join(" · ")}</span>
            </div>
            <div className="stat">
              <span className="stat__label">Input size</span>
              <strong>{project.training.image_size} px</strong>
              <span className="stat__hint">{project.task}</span>
            </div>
            <div className="stat">
              <span className="stat__label">YOLO variants</span>
              <strong>{project.models.length}</strong>
              <span className="stat__hint">{project.models.map((model) => model.name).join(" · ")}</span>
            </div>
          </div>

          <div className="status-card__details">
            <div className="class-panel">
              <h4>Detection classes</h4>
              <ul className="class-list">
                {project.classes.map((item) => (
                  <li key={item.key} className={`class-item class-item--${item.tone}`}>
                    <span className="class-item__icon" aria-hidden="true">
                      {item.tone === "safe" ? "✓" : "!"}
                    </span>
                    <div className="class-item__body">
                      <strong>{item.label}</strong>
                      <p>{item.summary}</p>
                    </div>
                    <code>{item.key}</code>
                  </li>
                ))}
              </ul>
            </div>

            <div className="split-panel">
              <h4>Dataset split</h4>
              {project.dataset_splits.map((split, index) => {
                const percent =
                  project.total_images > 0 ? (split.images / project.total_images) * 100 : 0;
                return (
                  <div className="split-row" key={split.name}>
                    <div className="split-row__head">
                      <span>{split.name}</span>
                      <strong>{split.images.toLocaleString("en-US")}</strong>
                    </div>
                    <div className="split-bar" aria-hidden="true">
                      <span
                        className={`split-bar__fill ${SPLIT_FILLS[index] ?? ""}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="training-chips" aria-label="Training settings">
                <span>
                  <b>{project.training.epochs}</b> epochs
                </span>
                <span>
                  <b>{project.training.batch_size}</b> batch
                </span>
                <span>
                  <b>{project.training.optimizer}</b> optimizer
                </span>
                <span>
                  seed <b>{project.training.seed}</b>
                </span>
                <span>{project.training.pretrained ? "pretrained" : "from scratch"}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
