import { useState, type ChangeEvent, type FormEvent } from "react";

import { ApiError, sendContactRequest, type ContactResponse } from "../api";

type FieldName = "name" | "email" | "organization" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;
type FormStatus = "idle" | "submitting" | "error" | "success";

interface FormValues {
  name: string;
  email: string;
  organization: string;
  message: string;
}

const EMPTY_VALUES: FormValues = {
  name: "",
  email: "",
  organization: "",
  message: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};
  const name = values.name.trim();
  const email = values.email.trim();
  const organization = values.organization.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.name = "Please enter your name (at least 2 characters).";
  } else if (name.length > 80) {
    errors.name = "Please keep your name under 80 characters.";
  }

  if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (organization.length > 120) {
    errors.organization = "Please keep this under 120 characters.";
  }

  if (message.length < 10) {
    errors.message = "Tell us a little more (at least 10 characters).";
  } else if (message.length > 1000) {
    errors.message = "Please keep your message under 1,000 characters.";
  }

  return errors;
}

export default function ContactForm() {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [formError, setFormError] = useState("");
  const [result, setResult] = useState<ContactResponse | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const field = event.target.name as FieldName;
    const { value } = event.target;

    setValues((previous) => ({ ...previous, [field]: value }));

    if (errors[field]) {
      setErrors((previous) => ({ ...previous, [field]: undefined }));
    }
    if (status === "error") {
      setStatus("idle");
      setFormError("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setStatus("submitting");
    setFormError("");

    try {
      const organization = values.organization.trim();
      const response = await sendContactRequest({
        name: values.name.trim(),
        email: values.email.trim(),
        ...(organization ? { organization } : {}),
        message: values.message.trim(),
      });
      setResult(response);
      setStatus("success");
    } catch (caught) {
      if (caught instanceof ApiError) {
        const serverFieldErrors: FieldErrors = {};
        for (const field of ["name", "email", "organization", "message"] as const) {
          const message = caught.fieldErrors[field];
          if (message) {
            serverFieldErrors[field] = message;
          }
        }
        if (Object.keys(serverFieldErrors).length > 0) {
          setErrors(serverFieldErrors);
        }
        setFormError(caught.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setStatus("error");
    }
  }

  function resetForm() {
    setValues(EMPTY_VALUES);
    setErrors({});
    setFormError("");
    setResult(null);
    setStatus("idle");
  }

  if (status === "success" && result) {
    return (
      <div className="contact-form contact-success" role="status" aria-live="polite">
        <span className="contact-success__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m5 12.5 4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3>Request received</h3>
        <p>{result.message}</p>
        <div className="contact-success__ref">
          <span>Reference</span>
          <strong>{result.reference_id}</strong>
        </div>
        <p className="contact-success__note">
          This demo API does not store submissions. Connect a database or email service to keep
          them.
        </p>
        <button type="button" className="btn btn--dark" onClick={resetForm}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate aria-label="Request a demo">
      <div className="form-row">
        <div className={`field${errors.name ? " field--error" : ""}`}>
          <label htmlFor="contact-name">Name</label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            value={values.name}
            onChange={handleChange}
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
          />
          {errors.name && (
            <span className="field__error" id="contact-name-error">
              {errors.name}
            </span>
          )}
        </div>

        <div className={`field${errors.email ? " field--error" : ""}`}>
          <label htmlFor="contact-email">Email</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="alex@company.com"
            value={values.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
          />
          {errors.email && (
            <span className="field__error" id="contact-email-error">
              {errors.email}
            </span>
          )}
        </div>
      </div>

      <div className={`field${errors.organization ? " field--error" : ""}`}>
        <label htmlFor="contact-organization">
          Organization <span>Optional</span>
        </label>
        <input
          id="contact-organization"
          name="organization"
          type="text"
          autoComplete="organization"
          placeholder="Company or team"
          value={values.organization}
          onChange={handleChange}
          maxLength={120}
          aria-invalid={Boolean(errors.organization)}
          aria-describedby={errors.organization ? "contact-organization-error" : undefined}
        />
        {errors.organization && (
          <span className="field__error" id="contact-organization-error">
            {errors.organization}
          </span>
        )}
      </div>

      <div className={`field field--message${errors.message ? " field--error" : ""}`}>
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          placeholder="Tell us about your site, use case, or question…"
          value={values.message}
          onChange={handleChange}
          maxLength={1000}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : "contact-message-count"}
        />
        <div className="field__meta">
          {errors.message ? (
            <span className="field__error" id="contact-message-error">
              {errors.message}
            </span>
          ) : (
            <span>At least 10 characters</span>
          )}
          <span className="field__count" id="contact-message-count">
            {values.message.length} / 1000
          </span>
        </div>
      </div>

      {status === "error" && formError && (
        <p className="form-alert" role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn--primary btn--wide" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Send request"}
        {status !== "submitting" && <span aria-hidden="true">→</span>}
      </button>
      <p className="form-note">
        Demo form only — submissions are validated by FastAPI and are not stored.
      </p>
    </form>
  );
}
