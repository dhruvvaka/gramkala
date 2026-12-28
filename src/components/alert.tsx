import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

interface AlertProps {
  tone?: "error" | "success" | "info";
  children: ReactNode;
  className?: string;
}

export function Alert({ tone = "error", children, className = "" }: AlertProps) {
  const Icon = tone === "error" ? CircleAlert : tone === "success" ? CircleCheck : Info;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`alert ${
        tone === "error" ? "alert-error" : tone === "success" ? "alert-success" : "alert-info"
      } ${className}`}
    >
      <Icon size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
