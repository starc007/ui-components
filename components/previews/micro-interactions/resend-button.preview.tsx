"use client";

import { useRef } from "react";
import { ResendButton } from "@/components/motion/resend-button";
import { useAutoplay } from "./autoplay";

export function ResendButtonPreview() {
  const button = useRef<HTMLButtonElement>(null);
  // Presses the button each loop; it only resends once the short cooldown ends.
  const stage = useAutoplay(() => button.current?.click(), 2000);

  return (
    <div {...stage}>
      <ResendButton
        ref={button}
        sound
        seconds={5}
        onResend={() => new Promise((resolve) => setTimeout(resolve, 700))}
      />
    </div>
  );
}
