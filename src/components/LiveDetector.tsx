import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";

import { ApiError, detectImage, type DetectionResponse } from "../api";

interface LiveDetectorProps {
  mode: "camera" | "video";
}

type CameraState = "idle" | "starting" | "live" | "error";

interface VideoSize {
  width: number;
  height: number;
}

const MAX_CAPTURE_WIDTH = 640;
const FRAME_DELAY_MS = 120;

function toneFor(label: string): "safe" | "risk" {
  return label === "no-hardhat" ? "risk" : "safe";
}

function LiveOverlay({ result, videoSize }: { result: DetectionResponse; videoSize: VideoSize }) {
  if (videoSize.width === 0 || videoSize.height === 0) {
    return null;
  }
  const scaleX = videoSize.width / result.image_width;
  const scaleY = videoSize.height / result.image_height;
  const fontSize = Math.max(12, videoSize.width * 0.022);

  return (
    <svg
      className="detector__overlay"
      viewBox={`0 0 ${videoSize.width} ${videoSize.height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {result.detections.map((detection, index) => {
        const [x1, y1, x2, y2] = detection.box;
        const left = x1 * scaleX;
        const top = y1 * scaleY;
        const width = Math.max(1, (x2 - x1) * scaleX);
        const height = Math.max(1, (y2 - y1) * scaleY);
        return (
          <g key={index} className={`det-box det-box--${toneFor(detection.label)}`}>
            <rect
              x={left}
              y={top}
              width={width}
              height={height}
              rx={Math.max(3, videoSize.width * 0.004)}
            />
            <text
              x={left + fontSize * 0.3}
              y={Math.max(fontSize, top - fontSize * 0.35)}
              fontSize={fontSize}
            >
              {detection.label} {detection.confidence.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function LiveDetector({ mode }: LiveDetectorProps) {
  const [conf, setConf] = useState(0.25);
  const confRef = useRef(conf);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string | null>(null);
  const [videoSize, setVideoSize] = useState<VideoSize>({ width: 0, height: 0 });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<DetectionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({ frames: 0, avgMs: 0 });

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const statsRef = useRef({ frames: 0, totalMs: 0 });
  const mountedRef = useRef(true);

  useEffect(() => {
    confRef.current = conf;
  }, [conf]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const releaseStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      releaseStream();
    };
  }, [releaseStream]);

  const resetStats = useCallback(() => {
    statsRef.current = { frames: 0, totalMs: 0 };
    setStats({ frames: 0, avgMs: 0 });
    setResult(null);
    setError(null);
  }, []);

  // ---- Camera source -------------------------------------------------------

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("error");
      setError(
        "Camera access needs a secure context (http://localhost or HTTPS) and a browser with getUserMedia support.",
      );
      return;
    }
    releaseStream();
    setCameraState("starting");
    resetStats();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      const video = videoRef.current;
      if (!mountedRef.current || !video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();
      if (!mountedRef.current) {
        return;
      }
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setVideoSize({ width: video.videoWidth, height: video.videoHeight });
      }
      setCameraState("live");
      setRunning(true);
    } catch (caught) {
      releaseStream();
      if (!mountedRef.current) {
        return;
      }
      setCameraState("error");
      const name = caught instanceof DOMException ? caught.name : "";
      if (name === "NotAllowedError") {
        setError("Camera permission was denied. Allow camera access in your browser and try again.");
      } else if (name === "NotFoundError") {
        setError("No camera was found on this device.");
      } else if (name === "NotReadableError") {
        setError("The camera is already in use by another application.");
      } else {
        setError("Could not start the camera. Check browser permissions and try again.");
      }
    }
  };

  const stopCamera = () => {
    setRunning(false);
    releaseStream();
    setCameraState("idle");
    setVideoSize({ width: 0, height: 0 });
    resetStats();
  };

  // ---- Uploaded video source ----------------------------------------------

  const onVideoPicked = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!next) {
      return;
    }
    if (!next.type.startsWith("video/")) {
      setError("Please choose a video file (MP4, WebM or Ogg).");
      return;
    }
    setRunning(false);
    setVideoSize({ width: 0, height: 0 });
    resetStats();
    setVideoName(next.name);
    setVideoUrl(URL.createObjectURL(next));
  };

  const onLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      setVideoSize({ width: video.videoWidth, height: video.videoHeight });
    }
    if (mode === "video" && videoUrl) {
      resetStats();
      void video.play().catch(() => {
        // Autoplay can be blocked; the user can press play on the video.
      });
    }
  };

  const onPlay = () => {
    if (mode !== "video") {
      return;
    }
    statsRef.current = { frames: 0, totalMs: 0 };
    setStats({ frames: 0, avgMs: 0 });
    setResult(null);
    setRunning(true);
  };

  const onPause = () => {
    if (mode === "video") {
      setRunning(false);
    }
  };

  const onSeeked = () => {
    if (mode !== "video") {
      return;
    }
    setResult(null);
    statsRef.current = { frames: 0, totalMs: 0 };
    setStats({ frames: 0, avgMs: 0 });
    const video = videoRef.current;
    if (video && !video.paused && !video.ended) {
      setRunning(true);
    }
  };

  // ---- Frame sampling loop (runs for camera and playing video) -------------

  useEffect(() => {
    if (!running) {
      return;
    }
    let cancelled = false;
    let timer: number | undefined;
    const canvas = canvasRef.current ?? (canvasRef.current = document.createElement("canvas"));

    const step = async () => {
      if (cancelled) {
        return;
      }
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        timer = window.setTimeout(() => void step(), 150);
        return;
      }
      if (mode === "video" && (video.paused || video.ended)) {
        setRunning(false);
        return;
      }

      const sourceWidth = video.videoWidth;
      const sourceHeight = video.videoHeight;
      const scale = Math.min(1, MAX_CAPTURE_WIDTH / sourceWidth);
      const captureWidth = Math.max(1, Math.round(sourceWidth * scale));
      const captureHeight = Math.max(1, Math.round(sourceHeight * scale));

      if (canvas.width !== captureWidth || canvas.height !== captureHeight) {
        canvas.width = captureWidth;
        canvas.height = captureHeight;
      }
      const context = canvas.getContext("2d");
      if (!context) {
        setError("Canvas 2D is not available in this browser.");
        setRunning(false);
        return;
      }
      context.drawImage(video, 0, 0, captureWidth, captureHeight);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.82);
      });
      if (cancelled) {
        return;
      }
      if (!blob) {
        timer = window.setTimeout(() => void step(), 250);
        return;
      }

      try {
        const next = await detectImage(
          new File([blob], "frame.jpg", { type: "image/jpeg" }),
          confRef.current,
        );
        if (cancelled) {
          return;
        }
        statsRef.current.frames += 1;
        statsRef.current.totalMs += next.inference_ms;
        setResult(next);
        setStats({
          frames: statsRef.current.frames,
          avgMs: statsRef.current.totalMs / statsRef.current.frames,
        });
        setError(null);
      } catch (caught) {
        if (cancelled) {
          return;
        }
        const message = caught instanceof ApiError ? caught.message : "Live detection failed.";
        setError(message);
        if (caught instanceof ApiError && (caught.status === 0 || caught.status >= 500)) {
          setRunning(false);
          return;
        }
      }

      if (!cancelled) {
        timer = window.setTimeout(() => void step(), FRAME_DELAY_MS);
      }
    };

    void step();
    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [running, mode, videoUrl]);

  const total = result?.detections.length ?? 0;
  const hardhats = result?.counts.hardhat ?? 0;
  const unprotected = result?.counts["no-hardhat"] ?? 0;
  const isCameraLive = mode === "camera" && cameraState === "live";
  const hasVideo = mode === "video" && videoUrl !== null;
  const isActive = isCameraLive || hasVideo;

  const statusText =
    mode === "camera"
      ? cameraState === "live"
        ? running
          ? "Camera detection running"
          : "Camera ready"
        : cameraState === "starting"
          ? "Requesting camera permission…"
          : "Camera off"
      : !videoUrl
        ? "No video loaded"
        : running
          ? "Video detection running"
          : "Paused — press play on the video to analyse";

  return (
    <div
      className="detector"
      id={`detector-panel-${mode}`}
      role="tabpanel"
      aria-labelledby={`detector-tab-${mode}`}
    >
      {mode === "video" ? (
        <input
          ref={fileInputRef}
          className="detector__file"
          type="file"
          accept="video/*"
          onChange={onVideoPicked}
        />
      ) : null}

      <div className="detector__stage">
        {mode === "camera" ? (
          <>
            <video
              ref={videoRef}
              className={`detector__video${cameraState === "live" ? "" : " detector__video--hidden"}`}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={onLoadedMetadata}
            />
            {cameraState === "live" && result ? (
              <LiveOverlay result={result} videoSize={videoSize} />
            ) : null}
            {cameraState !== "live" ? (
              <button
                type="button"
                className="detector__drop"
                onClick={() => void startCamera()}
                disabled={cameraState === "starting"}
              >
                <span className="detector__drop-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path
                      d="M4.5 8.5h2.2l1.3-2h8l1.3 2h2.2A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-8a1.5 1.5 0 0 1 1.5-1.5Z"
                      strokeLinejoin="round"
                    />
                    <circle cx="12" cy="13.5" r="3.4" />
                  </svg>
                </span>
                <strong>{cameraState === "starting" ? "Starting camera…" : "Open camera"}</strong>
                <span>Grant camera permission to test live detection on your webcam</span>
              </button>
            ) : null}
          </>
        ) : videoUrl ? (
          <div className="detector__canvas">
            <video
              ref={videoRef}
              className="detector__video"
              src={videoUrl}
              controls
              playsInline
              muted
              preload="metadata"
              onLoadedMetadata={onLoadedMetadata}
              onPlay={onPlay}
              onPause={onPause}
              onSeeked={onSeeked}
              onEnded={() => setRunning(false)}
              onError={() =>
                setError("This video could not be played in the browser. Try MP4 (H.264) or WebM.")
              }
            />
            {result ? <LiveOverlay result={result} videoSize={videoSize} /> : null}
          </div>
        ) : (
          <button
            type="button"
            className="detector__drop"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="detector__drop-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="6" width="13" height="12" rx="2.5" />
                <path d="m16 10.5 4.5-2.5v8L16 13.5" strokeLinejoin="round" />
                <path d="M9.5 10.2v3.6l3-1.8-3-1.8Z" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <strong>Upload a video to test</strong>
            <span>MP4, WebM or Ogg — plays here and runs YOLOv8n on sampled frames</span>
          </button>
        )}
      </div>

      <aside className="detector__panel">
        <div className="detector__controls">
          {mode === "camera" ? (
            cameraState === "live" ? (
              <button type="button" className="btn btn--ghost" onClick={stopCamera}>
                Stop camera
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => void startCamera()}
                disabled={cameraState === "starting"}
              >
                {cameraState === "starting"
                  ? "Starting…"
                  : cameraState === "error"
                    ? "Retry camera"
                    : "Open camera"}
              </button>
            )
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={running && !hasVideo}
            >
              {videoUrl ? "Change video" : "Upload video"}
            </button>
          )}
        </div>

        <p className="detector__live-status" aria-live="polite">
          <span
            className={`status-dot status-dot--${
              isActive && running ? "online" : cameraState === "starting" ? "checking" : "offline"
            }`}
            aria-hidden="true"
          />
          {statusText}
        </p>

        {videoName ? (
          <p className="detector__filename" title={videoName}>
            {videoName}
          </p>
        ) : null}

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
                ? `${unprotected} unprotected head${unprotected === 1 ? "" : "s"} in the latest frame.`
                : total > 0
                  ? "All detected heads in the latest frame are wearing hard hats."
                  : "No detections in the latest frame at this threshold."}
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
                <dt>Avg inference</dt>
                <dd>{stats.avgMs > 0 ? `${stats.avgMs.toFixed(1)} ms` : "—"}</dd>
              </div>
            </dl>

            <p className="detector__meta">
              {result.model} · frames tested {stats.frames} · latest {result.inference_ms.toFixed(1)} ms
              · conf ≥ {result.conf_threshold.toFixed(2)}
            </p>
          </div>
        ) : (
          !error && (
            <p className="detector__hint">
              {mode === "camera"
                ? "Click Open camera, allow access, and move in front of the webcam. Frames are sampled about four times per second, overlaid with detections, and never stored."
                : "Choose a video and it will play with a live detection overlay while it runs. Frames are sampled about four times per second and sent to the local API — nothing is stored."}
            </p>
          )
        )}
      </aside>
    </div>
  );
}
