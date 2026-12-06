import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Music, Pause, Play } from "lucide-react";
import { useConfig } from "@/features/invitation/hooks/use-config";
import MinimalEditorialLanding from "./landing-page";
import MinimalEditorialHero from "./hero";
import MinimalEditorialEvents from "./events";
import MinimalEditorialLocation from "./location";
import MinimalEditorialWishes from "./wishes";
import MinimalEditorialBottomBar from "./bottom-bar";

export default function MinimalEditorialTemplate({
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
        <MinimalEditorialLanding
          key="minimal-editorial-landing"
          onOpenInvitation={onOpenInvitation}
        />
      ) : (
        <motion.div
          key="minimal-editorial-main"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="relative min-h-screen w-full bg-[#F8EFEA]"
        >
          {toggle && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.94 }}
              onClick={toggle}
              aria-label={isPlaying ? "Музыканы тоқтату" : "Музыканы ойнату"}
              className="fixed top-4 right-4 z-50 w-10 h-10 bg-[#FFFDFB]/95 border border-[#C59B87] text-[#461B24] flex items-center justify-center shadow-sm hover:bg-[#461B24] hover:text-[#FDF7F2] transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </motion.button>
          )}

          <main className="w-full">
            <MinimalEditorialHero />
            <MinimalEditorialEvents />
            <MinimalEditorialLocation />
            <MinimalEditorialWishes />
          </main>

          <MinimalEditorialBottomBar />

          <AnimatePresence>
            {showToast && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50"
              >
                <div className="bg-[#461B24] text-[#FDF7F2] border border-[#C59B87]/40 px-4 py-2 flex items-center gap-2 text-xs font-editorial shadow-lg">
                  <Music className="w-3.5 h-3.5 animate-pulse" />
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
