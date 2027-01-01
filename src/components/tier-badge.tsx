import { IconCheck, IconStar } from "@/components/icons";
import { Badge } from "@/components/ui/primitives";
import type { Tier } from "@/config/features";

/** Which plan includes a feature. */
export function TierBadge({ tier }: { tier: Tier }) {
  return tier === "free" ? (
    <Badge tone="ok">
      <IconCheck size={12} /> Free
    </Badge>
  ) : (
    <Badge tone="accent">
      <IconStar size={12} /> Premium
    </Badge>
  );
}
