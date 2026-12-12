import { useInvitation } from "@/features/invitation/use-invitation";

export function useConfig() {
  const { config } = useInvitation();

  return config;
}