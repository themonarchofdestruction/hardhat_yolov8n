import type { ApiState, ProjectResponse } from "../api";

interface HeroProps {
  apiState: ApiState;
  project: ProjectResponse | null;
}

export default function Hero({ apiState, project }: HeroProps) {
  const inputSize = project?.training.image_size ?? 512;
  const apiLabel =
    apiState === "online" ? "API live" : apiState === "checking" ? "Connecting…" : "API offline";

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="container hero__inner">
        <div className="hero__content">
          <p className="eyebrow">
            <span className="eyebrow__bar" aria-hidden="true" />
            Construction safety · Computer vision
          </p>

          <h1 id="hero-title">
            Spot the <span className="hero__accent">hard hat.</span>
            <span className="hero__line">Protect every head.</span>
          </h1>

          <p className="hero__lead">
            An object-detection project that teaches compact YOLO models to tell a protected
            worker from an unprotected one — so unsafe moments don&apos;t go unnoticed.
          </p>

          <div className="hero__actions">
            <a className="btn btn--primary" href="#contact">
              Request a demo <span aria-hidden="true">→</span>
            </a>
            <a className="btn btn--ghost" href="#overview">
              Explore the project
            </a>
          </div>

          <ul className="hero__meta" aria-label="Project highlights">
            <li>
              <strong>{(project?.total_images ?? 19745).toLocaleString("en-US")}</strong>
              <span>labelled images</span>
            </li>
            <li>
              <strong>{project?.classes.length ?? 2}</strong>
              <span>safety classes</span>
            </li>
            <li>
              <strong>{project?.models.length ?? 3}</strong>
              <span>YOLO variants</span>
            </li>
          </ul>
        </div>

        <figure className="hero__visual">
          <div className="scan-card">
            <div className="scan-card__top">
              <span className="scan-card__label">
                <span className="pulse-dot" aria-hidden="true" />
                Detection preview
              </span>
              <span className="scan-card__tag">Illustration</span>
            </div>

            <div className="scan-frame">
              <img
                src="/hero-site.jpg"
                alt="Two construction workers wearing hard hats and safety vests on a building site"
                width={1200}
                height={794}
              />
              <div className="scan-frame__shade" aria-hidden="true" />
              <div className="detect-box detect-box--one" aria-hidden="true">
                <span className="detect-box__tag">
                  hardhat <b>0.94</b>
                </span>
              </div>
              <div className="detect-box detect-box--two" aria-hidden="true">
                <span className="detect-box__tag">
                  hardhat <b>0.91</b>
                </span>
              </div>
              <div className="scan-line" aria-hidden="true" />
            </div>

            <figcaption className="scan-card__bottom">
              <div>
                <span className="scan-card__key">Classes</span>
                <span>hardhat · no-hardhat</span>
              </div>
              <div>
                <span className="scan-card__key">Input</span>
                <span>
                  {inputSize} × {inputSize}
                </span>
              </div>
              <div className="scan-card__status">
                <span className={`status-dot status-dot--${apiState}`} aria-hidden="true" />
                {apiLabel}
              </div>
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}
