import { createContext, useContext, useMemo, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchInvitation } from "@/services/api";
import {
  getWeddingUid,
  storeWeddingUid,
  storeGuestName,
  hasInvitationData,
} from "@/lib/invitation-storage";
import { safeBase64 } from "@/lib/base64";
import { isDemoUid } from "@/templates/registry";

const InvitationContext = createContext(null);

/**
 * InvitationProvider component
 * Provides the invitation UID and config data throughout the app
 *
 * Security Features:
 * - Stores UID in localStorage to hide from URL
 * - Cleans URL after extracting parameters
 * - Prevents Wayback Machine scraping
 * - 30-day expiration for stored data
 * - Automatically updates when different UID or guest name is provided
 *
 * The UID priority:
 * 1. URL parameters (if different from stored, updates localStorage)
 * 2. localStorage (if not expired and no URL override)
 * 3. Environment variable: VITE_INVITATION_UID
 *
 * @example
 * <InvitationProvider>
 * <App />
 * </InvitationProvider>
 */
export function InvitationProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const invitationUid = useMemo(() => {
    // Extract UID from URL first (to check if it's different)
    let uidFromUrl = null;

    // 1. Try to get UID from URL path (e.g., /rifqi-dina-2025)
    const pathSegments = location.pathname.split("/").filter(Boolean);
    if (pathSegments.length > 0) {
      uidFromUrl = pathSegments[0];
    }

    // 2. Try to get UID from URL query parameter (legacy support)
    if (!uidFromUrl) {
      const urlParams = new URLSearchParams(location.search);
      uidFromUrl = urlParams.get("uid");
    }

    // Check if we have a stored UID
    const storedUid = getWeddingUid();

    // If URL has UID and it's different from stored, update localStorage
    if (uidFromUrl && uidFromUrl !== storedUid) {
      console.log(`Updating invitation from "${storedUid}" to "${uidFromUrl}"`);
      storeWeddingUid(uidFromUrl);
      return uidFromUrl;
    }

    // If URL has UID (same as stored or no stored), use it
    if (uidFromUrl) {
      storeWeddingUid(uidFromUrl);
      return uidFromUrl;
    }

    // If no URL UID but have stored UID, use stored
    if (storedUid) {
      return storedUid;
    }

    // 3. Fallback to environment variable
    const uidFromEnv = import.meta.env.VITE_INVITATION_UID;

    if (uidFromEnv) {
      storeWeddingUid(uidFromEnv);
      return uidFromEnv;
    }

    // If no UID is provided, log a warning
    console.warn(
      "No invitation UID found. Please provide /your-uid in the URL or set VITE_INVITATION_UID in .env",
    );
    return null;
  }, [location.pathname, location.search]);

  // Extract and store guest name from URL, then clean URL
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const guestParam = urlParams.get("guest");
    const uidParam = urlParams.get("uid");

    // Store guest name if present (even if different from stored - auto-update)
    if (guestParam) {
      try {
        const decodedName = safeBase64.decode(guestParam);
        if (decodedName) {
          const storedName = localStorage.getItem("sakeenah_guest_name");
          if (decodedName !== storedName) {
            console.log(
              `Updating guest name from "${storedName}" to "${decodedName}"`,
            );
          }
          storeGuestName(decodedName);
        }
      } catch (error) {
        console.error("Error decoding guest name:", error);
      }
    }

    const isDemo = isDemoUid(invitationUid);
    const shouldStripTemplate = !isDemo && urlParams.has("template");

    // Clean URL if there are query parameters that need hiding or stripping
    if (urlParams.has("guest") || urlParams.has("uid") || shouldStripTemplate) {
      if (hasInvitationData() || shouldStripTemplate) {
        // If they used the legacy `?uid=XYZ` on the root domain, promote it to a clean path `/XYZ`
        let targetPath = location.pathname;
        if (targetPath === "/" && uidParam) {
          targetPath = `/${uidParam}`;
        }

        // Preserve `?template=<id>` ONLY for demo invitations (`demo` or `demo-*`)
        const preservedParams = new URLSearchParams(urlParams);
        preservedParams.delete("guest");
        preservedParams.delete("uid");
        if (!isDemo) {
          preservedParams.delete("template");
        }
        const remainingQuery = preservedParams.toString();
        const nextUrl = remainingQuery
          ? `${targetPath}?${remainingQuery}`
          : targetPath;

        // Replace state: update URL while stripping hidden/disallowed parameters
        window.history.replaceState({}, "", nextUrl);
      }
    }
  }, [invitationUid, location.pathname, location.search, navigate]);

  const {
    data: config,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["invitation", invitationUid],
    queryFn: async () => {
      const response = await fetchInvitation(invitationUid);

      // Если данные пришли, просто возвращаем их (они уже без обертки!)
      // Если это ошибка, бэкенд и так выдаст response.error, и сработает catch в самом api.js
      if (response) {
        return response;
      }

      throw new Error("Failed to load invitation");
    },
    enabled: !!invitationUid,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  return (
    <InvitationContext.Provider
      value={{ uid: invitationUid, config, isLoading, error: error?.message }}
    >
      {children}
    </InvitationContext.Provider>
  );
}

/**
 * Custom hook to access the invitation UID
 *
 * @returns {object} Object containing the invitation UID
 * @throws {Error} If used outside of InvitationProvider
 *
 * @example
 * const { uid } = useInvitation();
 */
export function useInvitation() {
  const context = useContext(InvitationContext);

  if (context === null) {
    throw new Error("useInvitation must be used within InvitationProvider");
  }

  return context;
}