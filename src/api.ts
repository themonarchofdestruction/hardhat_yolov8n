export type ApiState = "checking" | "online" | "offline";

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  timestamp: string;
}

export interface ProjectClass {
  key: "hardhat" | "no-hardhat";
  label: string;
  summary: string;
  tone: "safe" | "risk";
}

export interface DatasetSplit {
  name: string;
  images: number;
}

export interface TrainingConfig {
  image_size: number;
  epochs: number;
  batch_size: number;
  optimizer: string;
  seed: number;
  pretrained: boolean;
}

export interface ModelVariant {
  name: string;
  config: string;
  role: string;
}

export interface ProjectResponse {
  title: string;
  tagline: string;
  summary: string;
  task: string;
  classes: ProjectClass[];
  dataset_splits: DatasetSplit[];
  total_images: number;
  training: TrainingConfig;
  models: ModelVariant[];
}

export interface ContactRequest {
  name: string;
  email: string;
  organization?: string;
  message: string;
}

export interface ContactResponse {
  success: boolean;
  message: string;
  reference_id: string;
}

export interface Detection {
  class_id: number;
  label: string;
  confidence: number;
  box: [number, number, number, number];
}

export interface DetectionResponse {
  model: string;
  image_width: number;
  image_height: number;
  inference_ms: number;
  counts: Record<string, number>;
  no_hardhat_detected: boolean;
  conf_threshold: number;
  detections: Detection[];
}

export interface ModelInfo {
  model: string;
  format: string;
  imgsz: number;
  classes: string[];
  default_conf: number;
  default_iou: number;
  available: boolean;
  model_file: string;
  size_mb: number | null;
  test_metrics: Record<string, number> | null;
}

type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(message: string, status = 0, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface ValidationIssue {
  loc?: Array<string | number>;
  msg?: string;
}

function readFieldErrors(detail: unknown): FieldErrors {
  const errors: FieldErrors = {};
  if (!Array.isArray(detail)) {
    return errors;
  }

  for (const issue of detail as ValidationIssue[]) {
    const field = issue.loc?.[issue.loc.length - 1];
    if (typeof field === "string" && field !== "body" && issue.msg) {
      errors[field] = issue.msg.replace(/^Value error, /, "");
    }
  }

  return errors;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError("Cannot reach the API. Make sure the FastAPI server is running on port 8000.");
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const detail = (payload as { detail?: unknown } | null)?.detail;
    const fieldErrors = readFieldErrors(detail);

    let message = `Request failed with status ${response.status}.`;
    if (typeof detail === "string") {
      message = detail;
    } else if (Object.keys(fieldErrors).length > 0) {
      message = "Please check the highlighted fields and try again.";
    }

    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload as T;
}

export function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/api/health");
}

export function getProject(): Promise<ProjectResponse> {
  return request<ProjectResponse>("/api/project");
}

export function sendContactRequest(payload: ContactRequest): Promise<ContactResponse> {
  return request<ContactResponse>("/api/contact", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getModelInfo(): Promise<ModelInfo> {
  return request<ModelInfo>("/api/model");
}

export function detectImage(
  file: File,
  conf = 0.25,
  iou = 0.7,
): Promise<DetectionResponse> {
  const form = new FormData();
  form.append("file", file);
  const query = new URLSearchParams({ conf: String(conf), iou: String(iou) });
  return request<DetectionResponse>(`/api/detect?${query.toString()}`, {
    method: "POST",
    body: form,
  });
}
