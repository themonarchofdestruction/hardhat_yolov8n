import { useCallback, useEffect, useState, type ReactNode } from "react";

import {
  ApiError,
  getHealth,
  getProject,
  type ApiState,
  type HealthResponse,
  type ProjectResponse,
} from "./api";
import ContactForm from "./components/ContactForm";
import Detector from "./components/Detector";
import Hero from "./components/Hero";
import Navbar, { HelmetMark } from "./components/Navbar";
import StatusCard from "./components/StatusCard";

interface Feature {
  title: string;
  text: string;
  icon: ReactNode;
}

const FEATURES: Feature[] = [
  {
    title: "Two-class detection",
    text: "The detector separates hardhat from no-hardhat, so an unprotected head stands out clearly from a protected one.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="12" cy="12" r="2.6" />
        <path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Three compact models",
    text: "YOLOv8n, YOLO11n, and YOLO26n share the same training settings for a like-for-like comparison.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="m12 3 9 5-9 5-9-5 9-5Z" strokeLinejoin="round" />
        <path d="m3 12.5 9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m3 17 9 5 9-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: "Reproducible pipeline",
    text: "A fixed seed, explicit data splits, and documented settings keep every experiment easy to rerun and audit.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M12 2.8 5 5.8v5.4c0 4.4 2.9 8.1 7 10 4.1-1.9 7-5.6 7-10V5.8l-7-3Z" strokeLinejoin="round" />
        <path d="m8.8 12 2.2 2.2 4.2-4.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

const WORKFLOW = [
  {
    number: "01",
    title: "Curate",
    text: "Collect and split 19,745 annotated site images into training, validation, and test sets.",
  },
  {
    number: "02",
    title: "Train",
    text: "Fit three compact YOLO variants from scratch at 512 px for 20 epochs under one recipe.",
  },
  {
    number: "03",
    title: "Evaluate",
    text: "Compare precision, recall, and mAP across models to choose the strongest detector.",
  },
  {
    number: "04",
    title: "Deploy",
    text: "Export YOLOv8n to ONNX behind a FastAPI endpoint and run live hard-hat detection in the browser.",
  },
];

const CONTACT_POINTS = [
  "A walkthrough of the detection pipeline and dataset",
  "Questions about the model comparison and metrics",
  "Collaboration on a workplace-safety pilot",
];

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [apiState, setApiState] = useState<ApiState>("checking");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProjectData = useCallback(async () => {
    setLoading(true);
    setApiState("checking");
    setError(null);

    try {
      const [healthData, projectData] = await Promise.all([getHealth(), getProject()]);
      setHealth(healthData);
      setProject(projectData);
      setApiState("online");
    } catch (caught) {
      setHealth(null);
      setProject(null);
      setApiState("offline");
      setError(
        caught instanceof ApiError ? caught.message : "Unable to load the project snapshot.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjectData();
  }, [loadProjectData]);

  return (
    <div id="top" className="site-shell">
      <Navbar apiState={apiState} />

      <main>
        <Hero apiState={apiState} project={project} />

        <section id="overview" className="section overview" aria-labelledby="overview-title">
          <div className="container">
            <div className="section-heading">
              <p className="eyebrow eyebrow--ink">
                <span className="eyebrow__bar" aria-hidden="true" />
                Project at a glance
              </p>
              <h2 id="overview-title">
                Safety intelligence,
                <span className="section-heading__soft">grounded in real data.</span>
              </h2>
              <p className="section-heading__lead">
                This project compares compact YOLO detectors on a large annotated hard-hat dataset.
                The snapshot below is loaded live from the FastAPI backend.
              </p>
            </div>

            <StatusCard
              health={health}
              project={project}
              loading={loading}
              error={error}
              apiState={apiState}
              onRetry={loadProjectData}
            />

            <div className="feature-grid">
              {FEATURES.map((feature) => (
                <article className="feature-card" key={feature.title}>
                  <span className="feature-card__icon">{feature.icon}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <Detector />

        <section id="workflow" className="section workflow" aria-labelledby="workflow-title">
          <div className="container">
            <div className="workflow__top">
              <div>
                <p className="eyebrow">
                  <span className="eyebrow__bar" aria-hidden="true" />
                  How it works
                </p>
                <h2 id="workflow-title">From pixels to protection.</h2>
              </div>
              <p className="workflow__lead">
                Every experiment follows the same reproducible recipe so the three detectors can be
                compared fairly. YOLOv8n won the test comparison and now runs live above.
              </p>
            </div>

            <ol className="workflow-grid">
              {WORKFLOW.map((step) => (
                <li className="workflow-step" key={step.number}>
                  <span className="workflow-step__number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="contact" className="section contact" aria-labelledby="contact-title">
          <div className="container contact__grid">
            <div className="contact__intro">
              <p className="eyebrow eyebrow--ink">
                <span className="eyebrow__bar" aria-hidden="true" />
                Get in touch
              </p>
              <h2 id="contact-title">Put safer sites on the roadmap.</h2>
              <p>
                Exploring a workplace-safety use case, or curious how the models compare? Send a
                short note and watch the demo API validate it end to end.
              </p>

              <ul className="contact__list">
                {CONTACT_POINTS.map((point, index) => (
                  <li key={point}>
                    <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    {point}
                  </li>
                ))}
              </ul>

              <div className="contact__docs">
                <p>For developers</p>
                <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer">
                  Open the FastAPI docs <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <ContactForm />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <a className="brand brand--footer" href="#top" aria-label="Hard Hat Detection — back to top">
            <span className="brand__mark" aria-hidden="true">
              <HelmetMark />
            </span>
            <span className="brand__name">Hard Hat Detection</span>
          </a>
          <p>FastAPI · React · TypeScript — local demo, no submissions stored.</p>
          <p className="site-footer__credit">Site photo via Unsplash</p>
        </div>
      </footer>
    </div>
  );
}
