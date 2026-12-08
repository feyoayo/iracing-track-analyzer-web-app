"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import type { PreparedSeason } from "@/lib/types";
import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, History, Route } from "lucide-react";

import { SiteHeader } from "@/components/layout/SiteHeader";
import { TrackUsagePanel } from "@/components/tracks/TrackUsagePanel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import type { TrackUsageResult } from "@/lib/tracks/findTrackUsage";

export function TrackDetailPage({
  season,
  seasonName,
  usage,
  authSlot,
  utilitySlot,
  isAuthenticated,
  initialOwned,
}: {
  season: PreparedSeason;
  seasonName: string;
  usage: TrackUsageResult;
  authSlot?: ReactNode;
  utilitySlot?: ReactNode;
  isAuthenticated: boolean;
  initialOwned: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [owned, setOwned] = useState(initialOwned);
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function changeOwned(nextOwned: boolean) {
    setPending(true);
    setSaveError(false);
    try {
      const response = await fetch("/api/owned-tracks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId: usage.trackId, owned: nextOwned }),
      });
      if (!response.ok) throw new Error("Save failed");
      setOwned(nextOwned);
      router.refresh();
    } catch {
      setSaveError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-4 px-4 pb-24 md:px-6">
      <SiteHeader
        currentTab="tracks"
        season={season}
        title={usage.trackName}
        description="Current-season usage and prepared historical appearances for the selected track."
        authSlot={authSlot}
        utilitySlot={utilitySlot}
      />

      <div>
        <Link
          href="/tracks"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("Back to tracks")}
        </Link>
      </div>

      <section className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="grid gap-4">
          <Card>
            <CardContent className="grid gap-4 p-5">
              {isAuthenticated ? (
                <div className="grid gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                    <Checkbox
                      aria-label={t("Mark {name} as owned", { name: usage.trackName })}
                      checked={owned}
                      disabled={pending}
                      onCheckedChange={(checked) => void changeOwned(checked === true)}
                    />
                    {t("Owned")}
                  </label>
                  {saveError ? (
                    <p role="alert" className="text-sm text-destructive">
                      {t("Could not save account preference.")}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="grid gap-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Route className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-[0.12em]">
                    {t("Current season")}
                  </span>
                </div>
                <strong className="text-3xl font-semibold">
                  {usage.currentSeason.length}
                </strong>
                <p className="text-sm text-muted-foreground">
                  {t("Appearances in {season}", { season: seasonName })}
                </p>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <History className="h-4 w-4" />
                  <span className="text-xs font-medium uppercase tracking-[0.12em]">
                    {t("Prepared history")}
                  </span>
                </div>
                <strong className="text-3xl font-semibold">
                  {usage.history.length}
                </strong>
                <p className="text-sm text-muted-foreground">{t("Total indexed rows")}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {Array.from(new Set(usage.currentSeason.map((row) => row.seriesClass))).map(
                  (seriesClass) => (
                    <Badge key={seriesClass} variant="secondary">
                      {t(seriesClass)}
                    </Badge>
                  ),
                )}
              </div>
            </CardContent>
          </Card>
        </aside>

        <Card>
          <CardContent className="p-5">
            <TrackUsagePanel usage={usage} seasonName={seasonName} />
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
