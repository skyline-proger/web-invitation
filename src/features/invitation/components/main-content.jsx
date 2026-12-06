import { useRef } from "react";
import FixedBackground from "@/features/invitation/components/fixed-background";
import Hero from "@/features/invitation/components/hero";
import { Events } from "@/features/events";
import { Location } from "@/features/location";
import { Wishes } from "@/features/wishes";

// Main Invitation Content
export default function MainContent() {
  // Sentinel placed between the two opaque full-bleed curtain sections (Events & Location)
  const curtainBoundaryRef = useRef(null);

  return (
    <>
      <FixedBackground triggerRef={curtainBoundaryRef} />
      <Hero />
      <Events />
      <div
        ref={curtainBoundaryRef}
        className="h-0 w-full pointer-events-none"
        aria-hidden="true"
      />
      <Location />
      <Wishes />
    </>
  );
}
