import { motion, AnimatePresence } from "framer-motion";
import Confetti from "react-confetti";
import Marquee from "@/components/ui/marquee";
import {
  CheckCircle,
  Clock,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Send,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { formatEventDate } from "@/lib/format-event-date";
import {
  MIN_ADULTS,
  MAX_ADULTS,
  MIN_CHILDREN,
  MAX_CHILDREN,
  useWishesRsvp,
} from "@/templates/shared/use-wishes-rsvp";
import { OyuCorner, OyuDivider } from "./ornaments";

export default function KazakhRoyalWishes() {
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

  const renderStatusIcon = (status) => {
    const normalized = status?.toLowerCase();
    if (normalized === "attending") {
      return <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    }
    if (normalized === "not_attending" || normalized === "not-attending") {
      return <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
    }
    if (normalized === "maybe") {
      return <HelpCircle className="w-3.5 h-3.5 text-[#E5C989] shrink-0" />;
    }
    return null;
  };

  return (
    <>
      <section
        id="wishes"
        className="relative w-full overflow-hidden font-editorial text-[#FAF5EB] pt-20 pb-14"
        style={{
          backgroundColor: "#0B2D26",
          backgroundImage:
            "linear-gradient(180deg, rgba(11,45,38,0.88) 0%, rgba(15,61,52,0.78) 50%, rgba(9,34,28,0.95) 100%), url('/templates/kazakh-royal/emerald-marble.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {showConfetti && (
          <div className="fixed inset-0 z-[100] pointer-events-none">
            <Confetti
              recycle={false}
              numberOfPieces={180}
              colors={["#D8B772", "#FAF5EB", "#1F6F5B", "#F2DA9C"]}
            />
          </div>
        )}

        <div className="max-w-[430px] mx-auto px-5 text-center space-y-3 mb-10">
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#E5C989] font-semibold">
            Ақ тілек пен Растау
          </span>
          <h2 className="font-royal text-4xl sm:text-5xl font-semibold text-[#FAF5EB]">
            Қонақтар тілегі
          </h2>
          <p className="text-xs sm:text-sm text-[#FAF5EB]/75">
            Қатысуыңызды растап, жылы лебізіңізді қалдырыңыз
          </p>
          <div className="flex justify-center pt-1">
            <OyuDivider className="w-56 h-6" color="#D8B772" />
          </div>
        </div>

        {/* Wishes Marquee */}
        <div className="w-full max-w-3xl mx-auto mb-10">
          {isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-7 h-7 text-[#E5C989] animate-spin" />
            </div>
          )}

          {!isLoading && wishes && wishes.length > 0 && (
            <Marquee
              pauseOnHover={true}
              repeat={2}
              className="[--duration:55s] py-2"
            >
              {wishes.map((wish) => (
                <button
                  key={wish.id}
                  type="button"
                  onClick={() => setSelectedWish(wish)}
                  className="w-[280px] h-[155px] mx-3 text-left rounded-2xl bg-[#FAF5EB]/[0.08] backdrop-blur-md border border-[#D8B772]/35 p-4 flex flex-col justify-between hover:border-[#E5C989]/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#D8B772] text-[#0B2D26] flex items-center justify-center font-royal text-lg font-bold shrink-0">
                      {(wish.guest_name || wish.name || "?")[0].toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-semibold text-[#FAF5EB] truncate uppercase tracking-wider">
                          {wish.guest_name || wish.name}
                        </h4>
                        {renderStatusIcon(
                          wish.attendance_status || wish.attendance,
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-[#FAF5EB]/55 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <time>
                          {formatEventDate(wish.created_at, "short")}
                        </time>
                      </div>
                    </div>
                  </div>
                  <p className="font-royal italic text-base text-[#FAF5EB]/90 leading-snug line-clamp-3 mt-2">
                    &ldquo;{wish.message}&rdquo;
                  </p>
                </button>
              ))}
            </Marquee>
          )}
        </div>

        {/* Ivory Framed Family RSVP Card */}
        <div className="max-w-[430px] mx-auto px-5">
          {hasSubmittedWish ? (
            <div className="relative rounded-3xl bg-[#FAF5EB] text-[#0F3D34] border border-[#D8B772] p-8 text-center shadow-2xl">
              <OyuCorner
                position="tl"
                className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7"
              />
              <OyuCorner
                position="br"
                className="pointer-events-none absolute bottom-2.5 right-2.5 w-7 h-7"
              />
              <CheckCircle className="w-14 h-14 text-[#0F3D34] mx-auto mb-3" />
              <h3 className="font-royal text-3xl font-semibold">Рахмет!</h3>
              <p className="text-sm text-[#4D5C55] mt-2">
                Жауабыңыз бен ақ тілегіңіз сәтті қабылданды.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitWish}
              className="relative rounded-3xl bg-[#FAF5EB] text-[#172B26] border border-[#D8B772]/80 p-6 sm:p-7 shadow-[0_24px_50px_rgba(0,0,0,0.32)] space-y-5"
            >
              <OyuCorner
                position="tl"
                className="pointer-events-none absolute top-2.5 left-2.5 w-6 h-6"
              />
              <OyuCorner
                position="tr"
                className="pointer-events-none absolute top-2.5 right-2.5 w-6 h-6"
              />

              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.2em] text-[#7A6130] font-semibold flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#B68D40]" />
                  Сіздің аты-жөніңіз
                </label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  disabled={isNameFromInvitation}
                  placeholder="Атыңызды енгізіңіз"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#B68D40]/35 text-sm text-[#0F3D34] placeholder:text-[#8A948F] focus:border-[#0F3D34] transition-colors disabled:opacity-60"
                  required
                />
              </div>

              {/* Attendance Radio Pills */}
              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#7A6130] font-semibold block">
                  Келу мәртебесі
                </span>
                <div className="space-y-2">
                  {options.map((opt) => {
                    const isSelected = attendance === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => selectAttendance(opt.value)}
                        className={`w-full px-4 py-3 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between ${
                          isSelected
                            ? "bg-[#0F3D34] text-[#FAF5EB] border-[#0F3D34] shadow-sm"
                            : "bg-white text-[#172B26] border-[#B68D40]/30 hover:border-[#B68D40]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                            isSelected
                              ? "border-[#E5C989] bg-[#E5C989]"
                              : "border-[#B68D40]/50"
                          }`}
                        >
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0F3D34]" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Family Headcount Stepper (shown when ATTENDING) */}
              <AnimatePresence initial={false}>
                {attendance === "ATTENDING" && (
                  <motion.div
                    key="royal-family-counts"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl bg-[#F2E7D3]/75 border border-[#B68D40]/35 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-[0.18em] text-[#7A6130] font-semibold flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#B68D40]" />
                          Қонақтар саны
                        </span>
                        <span className="text-xs font-semibold text-[#0F3D34] tabular-nums">
                          Барлығы: {adultsCount + childrenCount}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        <div className="flex items-center justify-between rounded-xl bg-white border border-[#B68D40]/25 px-3.5 py-2.5">
                          <div>
                            <div className="text-xs font-semibold text-[#0F3D34]">
                              Ересектер
                            </div>
                            <div className="text-[10px] text-[#6B7671]">
                              {MIN_ADULTS}–{MAX_ADULTS} адам
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Ересектер санын азайту"
                              disabled={adultsCount <= MIN_ADULTS}
                              onClick={() => updateAdultsCount(-1)}
                              className="w-8 h-8 rounded-lg bg-[#FAF5EB] border border-[#B68D40]/40 text-[#0F3D34] flex items-center justify-center hover:bg-[#F2E7D3] disabled:opacity-35"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span
                              data-testid="adults-count"
                              className="w-6 text-center text-sm font-bold text-[#0F3D34] tabular-nums"
                            >
                              {adultsCount}
                            </span>
                            <button
                              type="button"
                              aria-label="Ересектер санын көбейту"
                              disabled={adultsCount >= MAX_ADULTS}
                              onClick={() => updateAdultsCount(1)}
                              className="w-8 h-8 rounded-lg bg-[#FAF5EB] border border-[#B68D40]/40 text-[#0F3D34] flex items-center justify-center hover:bg-[#F2E7D3] disabled:opacity-35"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-white border border-[#B68D40]/25 px-3.5 py-2.5">
                          <div>
                            <div className="text-xs font-semibold text-[#0F3D34]">
                              Балалар
                            </div>
                            <div className="text-[10px] text-[#6B7671]">
                              {MIN_CHILDREN}–{MAX_CHILDREN} бала
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              aria-label="Балалар санын азайту"
                              disabled={childrenCount <= MIN_CHILDREN}
                              onClick={() => updateChildrenCount(-1)}
                              className="w-8 h-8 rounded-lg bg-[#FAF5EB] border border-[#B68D40]/40 text-[#0F3D34] flex items-center justify-center hover:bg-[#F2E7D3] disabled:opacity-35"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span
                              data-testid="children-count"
                              className="w-6 text-center text-sm font-bold text-[#0F3D34] tabular-nums"
                            >
                              {childrenCount}
                            </span>
                            <button
                              type="button"
                              aria-label="Балалар санын көбейту"
                              disabled={childrenCount >= MAX_CHILDREN}
                              onClick={() => updateChildrenCount(1)}
                              className="w-8 h-8 rounded-lg bg-[#FAF5EB] border border-[#B68D40]/40 text-[#0F3D34] flex items-center justify-center hover:bg-[#F2E7D3] disabled:opacity-35"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Message */}
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-[0.2em] text-[#7A6130] font-semibold flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-[#B68D40]" />
                  Ақ тілегіңіз
                </label>
                <textarea
                  value={newWish}
                  onChange={(e) => setNewWish(e.target.value)}
                  placeholder="Жылы лебізіңізді жазыңыз..."
                  className="w-full h-28 px-4 py-3 rounded-xl bg-white border border-[#B68D40]/35 text-sm text-[#0F3D34] placeholder:text-[#8A948F] focus:border-[#0F3D34] transition-colors resize-none"
                  required
                />
              </div>

              {/* Public/Private Toggle */}
              <label className="flex items-start gap-3 rounded-xl bg-[#F2E7D3]/60 border border-[#B68D40]/25 px-3.5 py-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#0F3D34] shrink-0 cursor-pointer"
                />
                <span className="flex-1 text-left">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0F3D34]">
                    {isPublic ? (
                      <Eye className="w-3.5 h-3.5 text-[#B68D40] shrink-0" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#6B7671] shrink-0" />
                    )}
                    Тілекті сайтта көрсету
                  </span>
                  <span className="block text-[11px] text-[#5B6862] mt-0.5 leading-snug">
                    {isPublic
                      ? "Тілегіңіз шақыру бетіндегі тақтада көрсетіледі"
                      : "Тілегіңіз жасырын сақталып, тек той иелеріне көрінеді"}
                  </span>
                </span>
              </label>

              {errorMessage && (
                <p className="text-rose-700 text-xs text-center font-medium">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 rounded-full bg-[#0F3D34] text-[#FAF5EB] border border-[#D8B772]/60 font-semibold text-xs uppercase tracking-[0.22em] flex items-center justify-center gap-2.5 hover:bg-[#144B40] transition-colors shadow-lg disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#E5C989]" />
                ) : (
                  <Send className="w-4 h-4 text-[#E5C989]" />
                )}
                Жіберу
              </button>
            </form>
          )}
        </div>

        {/* Ceremonial Footer */}
        <footer className="mt-14 pb-20 text-center">
          <p className="text-[10px] uppercase tracking-[0.35em] text-[#E5C989]/60">
            MyShaqyru.kz
          </p>
        </footer>
      </section>

      {/* Wish Detail Modal */}
      <AnimatePresence>
        {selectedWish && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedWish(null)}
            className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-[#FAF5EB] text-[#0F3D34] border border-[#B68D40] rounded-3xl max-w-md w-full p-7 text-center shadow-2xl space-y-5"
            >
              <OyuCorner
                position="tl"
                className="pointer-events-none absolute top-2.5 left-2.5 w-7 h-7"
              />
              <OyuCorner
                position="br"
                className="pointer-events-none absolute bottom-2.5 right-2.5 w-7 h-7"
              />
              <div className="w-16 h-16 rounded-full bg-[#0F3D34] text-[#E5C989] border border-[#B68D40] flex items-center justify-center text-2xl font-royal font-semibold mx-auto">
                {(selectedWish.guest_name || selectedWish.name || "?")[0].toUpperCase()}
              </div>
              <h3 className="font-royal text-3xl font-semibold">
                {selectedWish.guest_name || selectedWish.name}
              </h3>
              <p className="font-royal italic text-lg leading-relaxed text-[#3E4E48]">
                &ldquo;{selectedWish.message}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSelectedWish(null)}
                className="px-8 py-2.5 rounded-full bg-[#0F3D34] text-[#FAF5EB] text-[11px] uppercase tracking-[0.22em] font-semibold"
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
