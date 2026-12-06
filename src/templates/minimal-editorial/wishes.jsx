import { motion, AnimatePresence } from "framer-motion";
import Confetti from "react-confetti";
import Marquee from "@/components/ui/marquee";
import {
  Check,
  CheckCircle,
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Plus,
  Send,
} from "lucide-react";
import { formatEventDate } from "@/lib/format-event-date";
import {
  MIN_ADULTS,
  MAX_ADULTS,
  MIN_CHILDREN,
  MAX_CHILDREN,
  useWishesRsvp,
} from "@/templates/shared/use-wishes-rsvp";

export default function MinimalEditorialWishes() {
  const {
    wishes,
    isLoading,
    guestName,
    setGuestName,
    isNameFromInvitation,
    attendance,
    selectAttendance,
    adultsCount,
    childrenCount,
    updateAdultsCount,
    updateChildrenCount,
    newWish,
    setNewWish,
    isPublic,
    setIsPublic,
    hasSubmittedWish,
    errorMessage,
    showConfetti,
    isSubmitting,
    handleSubmitWish,
    selectedWish,
    setSelectedWish,
    options,
  } = useWishesRsvp();

  const statusLabel = (status) => {
    const normalized = status?.toLowerCase();
    if (normalized === "attending") return "Келеді";
    if (normalized === "not_attending" || normalized === "not-attending") {
      return "Келе алмайды";
    }
    return "Растайды";
  };

  return (
    <>
      <section
        id="wishes"
        className="w-full bg-[#F8EFEA] text-[#2D1419] font-editorial pt-20 pb-12 border-t border-[#DFC4B8]"
      >
        {showConfetti && (
          <div className="fixed inset-0 z-[100] pointer-events-none">
            <Confetti
              recycle={false}
              numberOfPieces={140}
              colors={["#461B24", "#C59B87", "#F8EFEA", "#8B3A49", "#FDF7F2"]}
            />
          </div>
        )}

        <div className="max-w-[430px] mx-auto px-5">
          {/* Section Header */}
          <div className="border-b border-[#461B24]/30 pb-4 mb-8">
            <span className="block text-[10px] uppercase tracking-[0.26em] text-[#8B5E66] font-semibold">
              03 / Тілектер мен растау
            </span>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#461B24] tracking-tight">
              Қатысуды растау
            </h2>
          </div>

          {/* Warm Ivory Wishes & Confirmation Card */}
          {hasSubmittedWish ? (
            <div className="bg-[#FFFDFB] border border-[#DFC4B8] p-8 text-center space-y-3">
              <CheckCircle className="w-10 h-10 text-[#461B24] mx-auto stroke-[1.5]" />
              <h3 className="font-serif text-3xl text-[#461B24]">Рахмет!</h3>
              <p className="text-sm text-[#5A3B42]">
                Жауабыңыз бен тілегіңіз сақталды. Тойда кездескенше!
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitWish}
              className="bg-[#FFFDFB] border border-[#DFC4B8] p-6 space-y-6"
            >
              {/* Guest Name */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-[0.24em] text-[#7A565E] font-semibold">
                  Аты-жөніңіз
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  disabled={isNameFromInvitation}
                  placeholder="Атыңызды енгізіңіз"
                  className="w-full px-3.5 py-3 bg-[#F8EFEA]/65 border border-[#DFC4B8] text-sm text-[#2D1419] placeholder:text-[#A38188] focus:border-[#461B24] transition-colors disabled:opacity-55"
                  required
                />
              </div>

              {/* Attendance Selector */}
              <div className="space-y-2">
                <span className="block text-[10px] uppercase tracking-[0.24em] text-[#7A565E] font-semibold">
                  Келу мәртебесі
                </span>
                <div className="divide-y divide-[#DFC4B8] border border-[#DFC4B8]">
                  {options.map((opt) => {
                    const isSelected = attendance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => selectAttendance(opt.value)}
                        className={`w-full px-4 py-3 text-left text-xs sm:text-sm flex items-center justify-between transition-colors ${
                          isSelected
                            ? "bg-[#461B24] text-[#FDF7F2] font-semibold"
                            : "bg-[#FFFDFB] text-[#2D1419] hover:bg-[#F8EFEA]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Family Headcount Stepper */}
              <AnimatePresence initial={false}>
                {attendance === "ATTENDING" && (
                  <motion.div
                    key="editorial-family-counts"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="border border-[#DFC4B8] bg-[#F8EFEA]/65 divide-y divide-[#DFC4B8]">
                      <div className="px-4 py-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-[#7A565E] font-semibold">
                        <span>Қонақтар саны</span>
                        <span className="text-[#461B24] tabular-nums">
                          Барлығы: {adultsCount + childrenCount}
                        </span>
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-[#2D1419]">
                            Ересектер
                          </div>
                          <div className="text-[10px] text-[#8B5E66]">
                            {MIN_ADULTS}–{MAX_ADULTS} адам
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Ересектер санын азайту"
                            disabled={adultsCount <= MIN_ADULTS}
                            onClick={() => updateAdultsCount(-1)}
                            className="w-8 h-8 border border-[#C59B87] bg-[#FFFDFB] text-[#461B24] flex items-center justify-center hover:bg-[#461B24] hover:text-[#FDF7F2] disabled:opacity-35 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            data-testid="adults-count"
                            className="w-6 text-center text-sm font-semibold tabular-nums"
                          >
                            {adultsCount}
                          </span>
                          <button
                            type="button"
                            aria-label="Ересектер санын көбейту"
                            disabled={adultsCount >= MAX_ADULTS}
                            onClick={() => updateAdultsCount(1)}
                            className="w-8 h-8 border border-[#C59B87] bg-[#FFFDFB] text-[#461B24] flex items-center justify-center hover:bg-[#461B24] hover:text-[#FDF7F2] disabled:opacity-35 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-[#2D1419]">
                            Балалар
                          </div>
                          <div className="text-[10px] text-[#8B5E66]">
                            {MIN_CHILDREN}–{MAX_CHILDREN} бала
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Балалар санын азайту"
                            disabled={childrenCount <= MIN_CHILDREN}
                            onClick={() => updateChildrenCount(-1)}
                            className="w-8 h-8 border border-[#C59B87] bg-[#FFFDFB] text-[#461B24] flex items-center justify-center hover:bg-[#461B24] hover:text-[#FDF7F2] disabled:opacity-35 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            data-testid="children-count"
                            className="w-6 text-center text-sm font-semibold tabular-nums"
                          >
                            {childrenCount}
                          </span>
                          <button
                            type="button"
                            aria-label="Балалар санын көбейту"
                            disabled={childrenCount >= MAX_CHILDREN}
                            onClick={() => updateChildrenCount(1)}
                            className="w-8 h-8 border border-[#C59B87] bg-[#FFFDFB] text-[#461B24] flex items-center justify-center hover:bg-[#461B24] hover:text-[#FDF7F2] disabled:opacity-35 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Wish Message */}
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-[0.24em] text-[#7A565E] font-semibold">
                  Тілек сөзіңіз
                </label>
                <textarea
                  value={newWish}
                  onChange={(e) => setNewWish(e.target.value)}
                  placeholder="Жылы тілегіңізді қалдырыңыз..."
                  className="w-full h-28 px-3.5 py-3 bg-[#F8EFEA]/65 border border-[#DFC4B8] text-sm text-[#2D1419] placeholder:text-[#A38188] focus:border-[#461B24] transition-colors resize-none"
                  required
                />
              </div>

              {/* Public / Private Toggle */}
              <label className="flex items-start gap-3 border border-[#DFC4B8] bg-[#F8EFEA]/65 px-3.5 py-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#461B24] shrink-0 cursor-pointer"
                />
                <span className="flex-1 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#2D1419]">
                    {isPublic ? (
                      <Eye className="w-3.5 h-3.5 text-[#461B24] shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#8B5E66] shrink-0" />
                    )}
                    Тілекті сайтта көрсету
                  </span>
                  <span className="block text-[11px] text-[#7A565E] mt-0.5 leading-snug">
                    {isPublic
                      ? "Тілегіңіз қонақтар тақтасында көрсетіледі"
                      : "Тілегіңіз жасырын сақталып, тек той иелеріне көрінеді"}
                  </span>
                </span>
              </label>

              {errorMessage && (
                <p className="text-red-700 text-xs text-center font-medium">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 px-5 bg-[#461B24] text-[#FDF7F2] text-xs font-semibold uppercase tracking-[0.24em] flex items-center justify-center gap-2.5 hover:bg-[#5E2531] transition-colors disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Жіберу
              </button>
            </form>
          )}
        </div>

        {/* Editorial Wishes Strip */}
        <div className="mt-12 w-full max-w-3xl mx-auto">
          {isLoading && (
            <div className="flex justify-center py-6">
              <Loader2 className="w-6 h-6 text-[#8B5E66] animate-spin" />
            </div>
          )}

          {!isLoading && wishes && wishes.length > 0 && (
            <div className="space-y-4">
              <p className="max-w-[430px] mx-auto px-5 text-[10px] uppercase tracking-[0.26em] text-[#7A565E] font-semibold">
                Қонақтар тілегі ({wishes.length})
              </p>
              <Marquee
                pauseOnHover={true}
                repeat={2}
                className="[--duration:60s] py-1"
              >
                {wishes.map((wish) => (
                  <button
                    key={wish.id}
                    type="button"
                    onClick={() => setSelectedWish(wish)}
                    className="w-[275px] h-[160px] mx-2.5 bg-[#FFFDFB] border border-[#DFC4B8] p-5 text-left flex flex-col justify-between hover:border-[#461B24] transition-colors"
                  >
                    <p className="font-serif italic text-base text-[#2D1419] leading-snug line-clamp-3">
                      &ldquo;{wish.message}&rdquo;
                    </p>
                    <div className="pt-3 border-t border-[#EFE2DA] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#461B24] truncate">
                        {wish.guest_name || wish.name}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-[#8B5E66] shrink-0">
                        {statusLabel(wish.attendance_status || wish.attendance)}
                      </span>
                    </div>
                  </button>
                ))}
              </Marquee>
            </div>
          )}
        </div>

        <footer className="mt-14 pb-20 text-center">
          <p className="text-[10px] uppercase tracking-[0.34em] text-[#8B5E66]">
            MyShaqyru.kz
          </p>
        </footer>
      </section>

      {/* Wish Reader Modal */}
      <AnimatePresence>
        {selectedWish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedWish(null)}
            className="fixed inset-0 z-[200] bg-[#2D1419]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FFFDFB] border border-[#DFC4B8] max-w-md w-full p-7 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#EFE2DA] pb-3 text-[10px] uppercase tracking-[0.22em] text-[#8B5E66]">
                <span>{selectedWish.guest_name || selectedWish.name}</span>
                <span>{formatEventDate(selectedWish.created_at, "short")}</span>
              </div>
              <p className="font-serif italic text-xl leading-relaxed text-[#2D1419]">
                &ldquo;{selectedWish.message}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="w-full py-3 bg-[#461B24] text-[#FDF7F2] text-[10px] uppercase tracking-[0.24em] font-semibold hover:bg-[#5E2531] transition-colors"
              >
                Жабу
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
