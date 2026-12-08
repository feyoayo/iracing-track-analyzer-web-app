import { notFound } from "next/navigation";

import { HeaderAuth } from "@/components/auth/HeaderAuth";
import { FeedbackDialog } from "@/components/feedback/FeedbackDialog";
import { TrackDetailPage } from "@/components/tracks/TrackDetailPage";
import { getLatestPreparedData } from "@/lib/data/preparedData";
import { getOwnedTrackIds } from "@/lib/db/preferences";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getTrackUsageById } from "@/lib/tracks/findTrackUsage";

export default async function TrackPage({
  params,
}: {
  params: Promise<{ trackId: string }>;
}) {
  const [{ season, tracksIndex }, resolvedParams] = await Promise.all([
    getLatestPreparedData(),
    params,
  ]);
  const trackId = Number.parseInt(resolvedParams.trackId, 10);

  if (Number.isNaN(trackId)) {
    notFound();
  }

  const usage = getTrackUsageById(season, tracksIndex, trackId);
  if (!usage) {
    notFound();
  }

  const [authSlot, user] = await Promise.all([HeaderAuth(), getCurrentUser()]);
  const ownedTrackIds = user ? await getOwnedTrackIds(user.id).catch(() => []) : [];

  return (
    <TrackDetailPage
      key={`${trackId}-${user?.id ?? "guest"}`}
      season={season}
      seasonName={season.seasonName}
      usage={usage}
      isAuthenticated={Boolean(user)}
      initialOwned={ownedTrackIds.includes(trackId)}
      authSlot={authSlot}
      utilitySlot={<FeedbackDialog />}
    />
  );
}
