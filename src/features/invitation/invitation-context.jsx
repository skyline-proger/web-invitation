import { useMemo, useEffect } from "react";
import { useLocation } from "react-router-dom";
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
import { InvitationContext } from "./use-invitation";

/**
 * InvitationProvider component
 * Resolves the active invitation UID from URL -> localStorage -> env,
 * persists it cleanly in effects, decodes `?guest=`, strips hidden query params,
 * and loads invitation data via TanStack Query.
 */
export function InvitationProvider({ children }) {
  const location = useLocation();

  const uidFromUrl = useMemo(() => {
    const pathSegments = location.pathname.split("/").filter(Boolean);
    if (pathSegments.length > 0) {
      return pathSegments[0];
    }

    const urlParams = new URLSearchParams(location.search);
    return urlParams.get("uid") || null;
  }, [location.pathname, location.search]);

  const invitationUid = useMemo(() => {
    if (uidFromUrl) {
      return uidFromUrl;
    }

    if (typeof localStorage !== "undefined") {
      const storedUid = getWeddingUid();
      if (storedUid) {
        return storedUid;
      }
    }

    return import.meta.env.VITE_INVITATION_UID || null;
  }, [uidFromUrl]);

  const isPreviewMode = useMemo(() => {
    const previewParam = new URLSearchParams(location.search).get("preview");
    return previewParam === "1" || previewParam === "true";
  }, [location.search]);

  // Persist resolved UID & guest name to localStorage and clean hidden query parameters
  useEffect(() => {
    if (invitationUid && !isPreviewMode) {
      storeWeddingUid(invitationUid);
    }

    const urlParams = new URLSearchParams(location.search);
    const guestParam = urlParams.get("guest");
    const uidParam = urlParams.get("uid");

    if (guestParam) {
      try {
        const decodedName = safeBase64.decode(guestParam);
        if (decodedName) {
          storeGuestName(decodedName);
        }
      } catch (error) {
        console.error("Error decoding guest name:", error);
      }
    }

    const isDemo = isDemoUid(invitationUid);
    const shouldStripTemplate = !isDemo && urlParams.has("template");

    if (urlParams.has("guest") || urlParams.has("uid") || shouldStripTemplate) {
      if (hasInvitationData() || shouldStripTemplate) {
        let targetPath = location.pathname;
        if (targetPath === "/" && uidParam) {
          targetPath = `/${uidParam}`;
        }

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

        window.history.replaceState({}, "", nextUrl);
      }
    }
  }, [invitationUid, isPreviewMode, location.pathname, location.search]);

  const {
    data: config,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["invitation", invitationUid, isPreviewMode ? "preview" : "public"],
    queryFn: async () => {
      const response = await fetchInvitation(invitationUid, {
        preview: isPreviewMode,
      });
      if (response) {
        return response;
      }
      throw new Error("Failed to load invitation");
    },
    enabled: !!invitationUid,
    staleTime: isPreviewMode ? 0 : 10 * 60 * 1000,
  });

  return (
    <InvitationContext.Provider
      value={{ uid: invitationUid, config, isLoading, error: error?.message }}
    >
      {children}
    </InvitationContext.Provider>
  );
}
