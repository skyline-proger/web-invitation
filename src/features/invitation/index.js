// Invitation Feature - Core invitation display and state management
export { InvitationProvider, useInvitation } from "./invitation-context";
export { useConfig } from "./hooks/use-config";
export {
  BACKGROUND_IMAGES,
  BACKGROUND_THEMES,
  preloadBackgroundImages,
  resolveBackgroundTheme,
} from "./lib/background-theme";

// Components
export { default as FixedBackground } from "./components/fixed-background";
export { default as Hero } from "./components/hero";
export { default as LandingPage } from "./components/landing-page";
export { default as MainContent } from "./components/main-content";
