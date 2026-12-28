import type { ZodError } from "zod";

/** Shared state shape for useActionState forms. */
export interface ActionState {
  ok: boolean;
  message: string;
  error: string;
}

export const initialActionState: ActionState = { ok: false, message: "", error: "" };

export function fail(error: string): ActionState {
  return { ok: false, message: "", error };
}

export function succeed(message: string): ActionState {
  return { ok: true, message, error: "" };
}

export function firstIssue(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Please check the form and try again.";
  return issue.message;
}

/** Only allow same-site relative redirect targets. */
export function safeNextPath(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return null;
  return trimmed;
}

export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
