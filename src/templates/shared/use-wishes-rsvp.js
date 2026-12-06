import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useInvitation } from "@/features/invitation";
import { fetchWishes, createWish, checkWishSubmitted } from "@/services/api";
import { getGuestName } from "@/lib/invitation-storage";

export const MIN_ADULTS = 1;
export const MAX_ADULTS = 10;
export const MIN_CHILDREN = 0;
export const MAX_CHILDREN = 10;

export const ATTENDANCE_OPTIONS = [
  { value: "ATTENDING", label: "Иә, мен келемін" },
  { value: "NOT_ATTENDING", label: "Жоқ, мен келе алмаймын" },
  { value: "MAYBE", label: "Қалай болса да, кейін растаймын" },
];

export function generateIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wish_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Unified wishes feed & family RSVP submission hook shared across all templates.
 * Centralizes TanStack Query caching, idempotency keys, headcount normalization,
 * duplicate/rate-limit error handling, and public/private visibility toggles.
 */
export function useWishesRsvp() {
  const { uid } = useInvitation();
  const queryClient = useQueryClient();

  const [showConfetti, setShowConfetti] = useState(false);
  const [newWish, setNewWishState] = useState("");
  const [guestName, setGuestNameState] = useState("");
  const [attendance, setAttendance] = useState("");
  const [adultsCount, setAdultsCount] = useState(MIN_ADULTS);
  const [childrenCount, setChildrenCount] = useState(MIN_CHILDREN);
  const [isPublic, setIsPublicState] = useState(true);
  const [isNameFromInvitation, setIsNameFromInvitation] = useState(false);
  const [hasSubmittedWish, setHasSubmittedWish] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedWish, setSelectedWish] = useState(null);

  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  const resetIdempotencyKey = useCallback(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, []);

  useEffect(() => {
    const storedGuestName = getGuestName();
    if (storedGuestName) {
      setGuestNameState(storedGuestName);
      setIsNameFromInvitation(true);
    }
  }, []);

  useEffect(() => {
    const checkSubmissionStatus = async () => {
      if (uid && guestName && isNameFromInvitation) {
        try {
          const response = await checkWishSubmitted(uid, guestName);
          if (response.success && response.hasSubmitted) {
            setHasSubmittedWish(true);
          }
        } catch (error) {
          console.error("Error checking wish status:", error);
        }
      }
    };
    checkSubmissionStatus();
  }, [uid, guestName, isNameFromInvitation]);

  const { data: wishes = [], isLoading } = useQuery({
    queryKey: ["wishes", uid],
    queryFn: async () => {
      const response = await fetchWishes(uid);
      if (response) return response;
      throw new Error("Failed to load wishes");
    },
    enabled: !!uid,
    staleTime: 30 * 1000,
  });

  const createWishMutation = useMutation({
    mutationFn: (wishData) => createWish(uid, wishData),
    onSuccess: (createdWish) => {
      const wish = createdWish?.data ?? createdWish;
      if (!wish) return;

      if (wish.is_public !== false) {
        queryClient.setQueryData(["wishes", uid], (old = []) => {
          const list = Array.isArray(old) ? old : [];
          if (wish.id !== undefined && list.some((item) => item.id === wish.id)) {
            return list;
          }
          return [wish, ...list];
        });
      }

      queryClient.invalidateQueries({ queryKey: ["stats", uid] });
      queryClient.invalidateQueries({ queryKey: ["host-guests", uid] });

      setNewWishState("");
      setAttendance("");
      setAdultsCount(MIN_ADULTS);
      setChildrenCount(MIN_CHILDREN);
      setIsPublicState(true);
      resetIdempotencyKey();
      setHasSubmittedWish(true);
      setErrorMessage("");
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    },
    onError: (err) => {
      if (
        err.code === "DUPLICATE_WISH" ||
        err.message?.includes("already submitted")
      ) {
        setHasSubmittedWish(true);
        setErrorMessage("");
      } else if (err.code === "RATE_LIMITED" || err.status === 429) {
        setErrorMessage(
          "Тым көп сұраныс жіберілді. Бірнеше минуттан кейін қайта көріңіз.",
        );
        setTimeout(() => setErrorMessage(""), 5000);
      } else {
        setErrorMessage("Хабарлама жіберу сәтсіз. Қайта көрініңіз.");
        setTimeout(() => setErrorMessage(""), 5000);
      }
    },
  });

  const setGuestName = useCallback(
    (value) => {
      setGuestNameState(value);
      setIsNameFromInvitation(false);
      resetIdempotencyKey();
    },
    [resetIdempotencyKey],
  );

  const setNewWish = useCallback(
    (value) => {
      setNewWishState(value);
      resetIdempotencyKey();
    },
    [resetIdempotencyKey],
  );

  const setIsPublic = useCallback(
    (value) => {
      setIsPublicState(value);
      resetIdempotencyKey();
    },
    [resetIdempotencyKey],
  );

  const selectAttendance = useCallback(
    (nextStatus) => {
      setAttendance(nextStatus);
      resetIdempotencyKey();

      if (nextStatus === "ATTENDING") {
        setAdultsCount((prev) => (prev < MIN_ADULTS ? MIN_ADULTS : prev));
      } else if (nextStatus === "NOT_ATTENDING") {
        setAdultsCount(0);
        setChildrenCount(0);
      } else {
        setAdultsCount(MIN_ADULTS);
        setChildrenCount(MIN_CHILDREN);
      }
    },
    [resetIdempotencyKey],
  );

  const updateAdultsCount = useCallback(
    (delta) => {
      setAdultsCount((prev) => {
        const base = prev < MIN_ADULTS ? MIN_ADULTS : prev;
        return Math.min(MAX_ADULTS, Math.max(MIN_ADULTS, base + delta));
      });
      resetIdempotencyKey();
    },
    [resetIdempotencyKey],
  );

  const updateChildrenCount = useCallback(
    (delta) => {
      setChildrenCount((prev) =>
        Math.min(MAX_CHILDREN, Math.max(MIN_CHILDREN, prev + delta)),
      );
      resetIdempotencyKey();
    },
    [resetIdempotencyKey],
  );

  const handleSubmitWish = useCallback(
    async (e) => {
      e.preventDefault();
      if (createWishMutation.isPending) return;
      if (!newWish.trim() || !guestName.trim()) return;
      if (!uid) {
        setErrorMessage("Шақыру табылмады. Өтінем URL-ыңызды тексеріңіз.");
        setTimeout(() => setErrorMessage(""), 5000);
        return;
      }

      const attendanceStatus = attendance || "MAYBE";
      const isAttending = attendanceStatus === "ATTENDING";
      const isNotAttending = attendanceStatus === "NOT_ATTENDING";
      const normalizedAdults = isAttending
        ? Math.min(MAX_ADULTS, Math.max(MIN_ADULTS, adultsCount))
        : isNotAttending
          ? 0
          : MIN_ADULTS;
      const normalizedChildren = isAttending
        ? Math.min(MAX_CHILDREN, Math.max(MIN_CHILDREN, childrenCount))
        : 0;

      setErrorMessage("");
      createWishMutation.mutate({
        guest_name: guestName.trim(),
        message: newWish.trim(),
        attendance_status: attendanceStatus,
        adults_count: normalizedAdults,
        children_count: normalizedChildren,
        is_public: isPublic,
        idempotency_key: idempotencyKeyRef.current,
      });
    },
    [
      attendance,
      adultsCount,
      childrenCount,
      createWishMutation,
      guestName,
      isPublic,
      newWish,
      uid,
    ],
  );

  return {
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
    isSubmitting: createWishMutation.isPending,
    handleSubmitWish,
    selectedWish,
    setSelectedWish,
    options: ATTENDANCE_OPTIONS,
  };
}
