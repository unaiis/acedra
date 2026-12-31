import type { Decision } from "@/lib/reviews";

export const decisionName: Record<Decision, string> = {
  attention_needed: "Attention needed",
  no_action_now: "No action now",
  more_info_needed: "More info needed",
};
