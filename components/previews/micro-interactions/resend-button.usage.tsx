"use client";

import { ResendButton } from "@/components/motion/resend-button";

export function ResendButtonUsage() {
  return <ResendButton onResend={() => fetch("/api/otp/resend", { method: "POST" })} />;
}
