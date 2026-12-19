import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";

import { ApiError, detectImage, type DetectionResponse } from "../api";

const CLASS_LABELS: Record<string, string> = {
  hardhat: "Hard hat",
  "no-hardhat": "No hard hat",
};

function toneFor(label: string): "safe" | "risk" {
  return label === "no-hardhat" ? "risk" : "safe";
}

export default function PhotoDetector() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<DetectionResponse | null>(null);
  const [conf, setConf] = useState(0.25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const pickFile = (next: File | null) => {
    if (!next) {
      return;
    }
    if (!next.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    runId.current += 1;
    setFile(next);
    setPreviewUrl(URL.createObjectURL(next));
    setResult(null);
    setError(null);
    setLoading(false);
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    pickFile(event.target.files?.[0] ?? null);
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files?.[0] ?? null);
  };

  const clear = () => {
    runId.current += 1;
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setLoading(false);
  };

  const run = async () => {
    if (!file || loading) {
      return;
    }
    const id = ++runId.current;
    setLoading(true);
    setError(null);
    try {
      const next = await detectImage(file, conf);
      if (id === runId.current) {
        setResult(next);
      }
    } catch (caught) {
      if (id === runId.current) {
        setResult(null);
        setError(caught instanceof ApiError ? caught.message : "Detection failed. Please try again.");
      }
    } finally {
      if (id === runId.current) {
        setLoading(false);
      }
    }
  };

  const total = result?.detections.length ?? 0;
  const hardhats = result?.counts.hardhat ?? 0;
  const unprotected = result?.counts["no-hardhat"] ?? 0;

  return (
    <div className="detector" id="detector-panel-photo" role="tabpanel" aria-labelledby="detector-tab-photo">
      <div
        className={`detector__stage${dragging ? " detector__stage--dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          className="detector__file"
          type="file"
          accept="image/*"
          onChange={onInputChange}
        />

        {previewUrl ? (
          <div className="detector__canvas">
            <img src={previewUrl} alt="Uploaded site photo preview" />
            {result && (
              <svg
                className="detector__overlay"
                viewBox={`0 0 ${result.image_width} ${result.image_height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {result.detections.map((detection, index) => {
                  const [x1, y1, x2, y2] = detection.box;
                  const fontSize = Math.max(12, result.image_width * 0.02);
                  return (
                    <g key={index} className={`det-box det-box--${toneFor(detection.label)}`}>
                      <rect
                        x={x1}
                        y={y1}
                        width={Math.max(1, x2 - x1)}
                        height={Math.max(1, y2 - y1)}
                        rx={Math.max(3, result.image_width * 0.004)}
                      />
                      <text x={x1 + fontSize * 0.3} y={Math.max(fontSize, y1 - fontSize * 0.35)} fontSize={fontSize}>
                        {detection.label} {detection.confidence.toFixed(2)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        ) : (
          <button type="button" className="detector__drop" onClick={() => inputRef.current?.click()}>
            <span className="detector__drop-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4 15.5v2A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5v-2" strokeLinecap="round" />
              </svg>
            </span>
            <strong>Drop a site photo here</strong>
            <span>or click to browse — JPG, PNG or WebP up to 10 MB</span>
          </button>
        )}
      </div>

      <aside className="detector__panel">
        <div className="detector__controls">
          {previewUrl && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
            >
              Change image
            </button>
          )}
          <button type="button" className="btn btn--primary" onClick={run} disabled={!file || loading}>
            {loading ? "Detecting…" : "Run detection"}
          </button>
          {previewUrl && (
            <button type="button" className="btn btn--ghost" onClick={clear} disabled={loading}>
              Clear
            </button>
          )}
        </div>

        <label className="detector__slider">
          <span>
            Confidence threshold <strong>{conf.toFixed(2)}</strong>
          </span>
          <input
            type="range"
            min="0.05"
            max="0.90"
            step="0.05"
            value={conf}
            onChange={(event) => setConf(Number(event.target.value))}
            disabled={loading}
          />
        </label>

        {error && (
          <p className="detector__error" role="alert">
            {error}
          </p>
        )}

        {result ? (
          <div className="detector__result">
            <div
              className={`detector__alert detector__alert--${
                unprotected > 0 ? "risk" : total > 0 ? "safe" : "neutral"
              }`}
            >
              {unprotected > 0
                ? `${unprotected} unprotected head${unprotected === 1 ? "" : "s"} detected — review this photo.`
                : total > 0
                  ? "All detected heads are wearing hard hats."
                  : "No detections at this confidence threshold. Try lowering the threshold."}
            </div>

            <dl className="detector__stats">
              <div>
                <dt>Hard hats</dt>
                <dd>{hardhats}</dd>
              </div>
              <div>
                <dt>No hard hat</dt>
                <dd className={unprotected > 0 ? "detector__stat--risk" : undefined}>{unprotected}</dd>
              </div>
              <div>
                <dt>Inference</dt>
                <dd>{result.inference_ms.toFixed(1)} ms</dd>
              </div>
            </dl>

            {result.detections.length > 0 && (
              <ul className="detector__list">
                {result.detections.slice(0, 6).map((detection, index) => (
                  <li key={index}>
                    <span className={`detector__chip detector__chip--${toneFor(detection.label)}`}>
                      {CLASS_LABELS[detection.label] ?? detection.label}
                    </span>
                    <span className="detector__score">{Math.round(detection.confidence * 100)}%</span>
                  </li>
                ))}
                {result.detections.length > 6 && (
                  <li className="detector__more">+{result.detections.length - 6} more detections</li>
                )}
              </ul>
            )}

            <p className="detector__meta">
              {result.model} · ONNX Runtime · {result.image_width}×{result.image_height} px · conf ≥{" "}
              {result.conf_threshold.toFixed(2)}
            </p>
          </div>
        ) : (
          !error && (
            <p className="detector__hint">
              Choose a site photo, adjust the confidence threshold if needed, then run the
              deployed YOLOv8n model. Images are processed in memory and not stored.
            </p>
          )
        )}
      </aside>
    </div>
  );
}
