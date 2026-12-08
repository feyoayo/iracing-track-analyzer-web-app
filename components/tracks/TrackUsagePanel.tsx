"use client";

import { useState } from "react";
import { isUpcomingWeek } from "@/lib/analysis/seasonWeek";
import { useScheduleClock } from "@/lib/hooks/useScheduleClock";
import { formatRaceDate } from "@/lib/i18n/messages";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Clock3, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ClassIcon } from "@/components/analysis/ClassIcon";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { TrackUsageResult } from "@/lib/tracks/findTrackUsage";

export function TrackUsagePanel({ usage, seasonName }: {
  usage: TrackUsageResult;
  seasonName: string;
}) {
  const { t, locale } = useI18n();
  const [includePastWeeks, setIncludePastWeeks] = useState(false);
  const now = useScheduleClock();
  const currentAppearances = usage.currentSeason.filter(
    (row) => includePastWeeks || (now !== null && isUpcomingWeek(row.raceDate, now)),
  );
  const categories = Array.from(new Set(currentAppearances.map((row) => row.seriesClass)))
    .map((seriesClass) => ({
      seriesClass,
      appearances: currentAppearances.filter((row) => row.seriesClass === seriesClass),
    }));
  const pastAppearances = usage.history.filter(
    (row) => row.seasonName.localeCompare(seasonName, "en", { numeric: true }) < 0,
  );
  const appearanceCount = currentAppearances.length + pastAppearances.length;
  return (
    <section className="grid gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {t("Track history")}
          </p>
          <h2 className="mt-1 text-lg font-semibold">{usage.trackName}</h2>
        </div>
        <p className="text-right text-sm text-muted-foreground">
          {t("{count} total appearances", { count: appearanceCount })}
        </p>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
        <Checkbox
          checked={includePastWeeks}
          onCheckedChange={(checked) => setIncludePastWeeks(checked === true)}
        />
        {t("Include past weeks")}
      </label>

      <div className="grid gap-3 rounded-lg border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">{t("Current season")}</h3>
        </div>
        <div className="grid gap-2">
          {!now && !includePastWeeks ? (
            <p className="text-sm text-muted-foreground">{t("Checking current week…")}</p>
          ) : currentAppearances.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t(usage.currentSeason.length === 0 ? "No appearances in the current season." : "No upcoming weeks")}
            </p>
          ) : null}
          {categories.map(({ seriesClass, appearances }) => (
            <section key={seriesClass} aria-label={t(seriesClass)} className="grid gap-2">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <ClassIcon seriesClass={seriesClass} />
                {t(seriesClass)}
                <Badge variant="secondary">
                  {appearances.length}
                </Badge>
              </h4>
              {appearances.map((row) => (
                <div
                  key={`${row.seriesName}-${row.weekNumber}`}
                  className="rounded-md border bg-background p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-medium">{row.seriesName}</strong>
                    <Badge variant="secondary" className="bg-primary/10 text-primary">
                      {t("W{week}", { week: row.weekNumber })}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{formatRaceDate(row.raceDate, locale)}</p>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>

      <Separator />

      <div className="grid gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">{t("History")}</h3>
        </div>
        {pastAppearances.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No past seasons available.")}</p>
        ) : (
          <ScrollArea className="h-80 pr-3">
            <div className="grid gap-2">
              {pastAppearances.map((row) => (
                <div
                  key={`${row.seasonName}-${row.seriesName}-${row.weekNumber}`}
                  className="rounded-md border bg-background p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-medium">{row.seasonName}</strong>
                    <Badge variant="outline">{t("W{week}", { week: row.weekNumber })}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {row.seriesName}
                  </p>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    </section>
  );
}
