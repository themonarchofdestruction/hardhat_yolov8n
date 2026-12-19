import { useState, type ReactNode } from "react";

import LiveDetector from "./LiveDetector";
import PhotoDetector from "./PhotoDetector";

type Mode = "photo" | "camera" | "video";

const MODES: Array<{ id: Mode; label: string; icon: ReactNode }> = [
  {
    id: "photo",
    label: "Photo",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
        <circle cx="9" cy="10" r="1.8" />
        <path d="m5 17 4.5-4.2 3.2 2.8 2.6-2.2L20 17.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "camera",
    label: "Camera",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path
          d="M4.5 8.5h2.2l1.3-2h8l1.3 2h2.2A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-8a1.5 1.5 0 0 1 1.5-1.5Z"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="13.5" r="3.4" />
      </svg>
    ),
  },
  {
    id: "video",
    label: "Video",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3" y="6" width="13" height="12" rx="2.5" />
        <path d="m16 10.5 4.5-2.5v8L16 13.5" strokeLinejoin="round" />
        <path d="M9.5 10.2v3.6l3-1.8-3-1.8Z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

export default function Detector() {
  const [mode, setMode] = useState<Mode>("photo");

  return (
    <section id="detect" className="section detect" aria-labelledby="detect-title">
      <div className="container">
        <div className="section-heading">
          <p className="eyebrow eyebrow--ink">
            <span className="eyebrow__bar" aria-hidden="true" />
            Live deployment
          </p>
          <h2 id="detect-title">
            Test the deployed
            <span className="section-heading__soft"> YOLOv8n detector.</span>
          </h2>
          <p className="section-heading__lead">
            The strongest model from the comparison — YOLOv8n — is exported to ONNX and served
            by the FastAPI backend at <code>/api/detect</code>. Upload a site photo, open your
            camera, or play a video to test detection quality live in the browser.
          </p>
        </div>

        <div className="detector__tabs" role="tablist" aria-label="Detection input source">
          {MODES.map((item) => (
            <button
              key={item.id}
              id={`detector-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              aria-controls={`detector-panel-${item.id}`}
              className={`detector__tab${mode === item.id ? " detector__tab--active" : ""}`}
              onClick={() => setMode(item.id)}
            >
              <span className="detector__tab-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </div>

        {mode === "photo" ? <PhotoDetector /> : <LiveDetector key={mode} mode={mode} />}
      </div>
    </section>
  );
}
