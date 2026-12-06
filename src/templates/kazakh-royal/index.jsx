import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Music, PauseCircle, PlayCircle } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import KazakhRoyalLanding from "./landing-page";
import KazakhRoyalHero from "./hero";
import KazakhRoyalEvents from "./events";
import KazakhRoyalLocation from "./location";
import KazakhRoyalWishes from "./wishes";
import KazakhRoyalBottomBar from "./bottom-bar";

export default function KazakhRoyalTemplate({
  isInvitationOpen,
  onOpenInvitation,
  audioControls,
}) {
  const config = useConfig();
  const [showToast, setShowToast] = useState(false);
  const { isPlaying, toggle } = audioControls || {};

  useEffect(() => {
    if (isPlaying) {
      setShowToast(true);
      const timer = setTimeout(
        () => setShowToast(false),
        config?.audio?.toastDuration || 3000,
      );
      return () => clearTimeout(timer);
    }
    setShowToast(false);
    return undefined;
  }, [isPlaying, config?.audio?.toastDuration]);

  return (
    <AnimatePresence mode="wait">
      {!isInvitationOpen ? (
        <KazakhRoyalLanding
          key="kazakh-royal-landing"
          onOpenInvitation={onOpenInvitation}
        />
      ) : (
        <motion.div
          key="kazakh-royal-main"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="relative min-h-screen w-full bg-[#FAF5EB]"
        >
          {toggle && (
            <motion.button
              type="button"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={toggle}
              aria-label={isPlaying ? "Музыканы тоқтату" : "Музыканы ойнату"}
              className="fixed top-4 right-4 z-50 p-2.5 rounded-full bg-[#0F3D34]/95 text-[#E5C989] border border-[#D8B772]/60 shadow-[0_8px_24px_rgba(15,61,52,0.3)]"
            >
              {isPlaying ? (
                <PauseCircle className="w-6 h-6" />
              ) : (
                <PlayCircle className="w-6 h-6" />
              )}
            </motion.button>
          )}

          <main className="w-full">
            <KazakhRoyalHero />
            <KazakhRoyalEvents />
            <KazakhRoyalLocation />
            <KazakhRoyalWishes />
          </main>

          <KazakhRoyalBottomBar />

          <AnimatePresence>
            {showToast && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50"
              >
                <div className="bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/50 px-4 py-2 rounded-full flex items-center gap-2 shadow-xl text-xs font-editorial">
                  <Music className="w-3.5 h-3.5 text-[#E5C989] animate-pulse" />
                  <span className="whitespace-nowrap">
                    {config?.audio?.title || "Фондық әуен"}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
