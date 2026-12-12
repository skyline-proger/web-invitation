import { createContext, useContext } from "react";

export const InvitationContext = createContext(null);

/**
 * Custom hook to access the current invitation UID, config, loading, and error state.
 * @returns {{ uid: string | null, config: object | undefined, isLoading: boolean, error: string | undefined }}
 */
export function useInvitation() {
  const context = useContext(InvitationContext);

  if (context === null) {
    throw new Error("useInvitation must be used within InvitationProvider");
  }

  return context;
}
