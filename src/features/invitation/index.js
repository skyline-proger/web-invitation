// Invitation Feature - Core invitation display and state management
export { InvitationProvider } from "./invitation-context";
export { useInvitation } from "./use-invitation";
export { useConfig } from "./hooks/use-config";
export {
  BACKGROUND_IMAGES,
  BACKGROUND_THEMES,
  preloadBackgroundImages,
  resolveBackgroundTheme,
} from "./lib/background-theme";

// Default Classic Floral components (re-exported for backward compatibility)
export { default as FixedBackground } from "@/templates/classic-floral/fixed-background";
export { default as Hero } from "@/templates/classic-floral/hero";
export { default as LandingPage } from "@/templates/classic-floral/landing-page";
export { default as MainContent } from "@/templates/classic-floral/main-content";
