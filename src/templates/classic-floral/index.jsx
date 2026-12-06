import { useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { preloadBackgroundImages } from "@/features/invitation/lib/background-theme";
import LandingPage from "./landing-page";
import Layout from "./layout";
import MainContent from "./main-content";

export default function ClassicFloralTemplate({
  isInvitationOpen,
  onOpenInvitation,
  audioControls,
}) {
  useEffect(() => {
    preloadBackgroundImages();
  }, []);

  return (
    <AnimatePresence mode="wait">
      {!isInvitationOpen ? (
        <LandingPage key="landing" onOpenInvitation={onOpenInvitation} />
      ) : (
        <Layout key="main" audioControls={audioControls}>
          <MainContent />
        </Layout>
      )}
    </AnimatePresence>
  );
}
