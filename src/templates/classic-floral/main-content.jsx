import { useRef } from "react";
import FixedBackground from "./fixed-background";
import Hero from "./hero";
import Events from "./events";
import Location from "./location";
import Wishes from "./wishes";

export default function MainContent() {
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
