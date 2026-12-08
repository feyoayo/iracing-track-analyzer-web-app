import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { I18nProvider } from "@/components/i18n/I18nProvider";
import { TrackUsagePanel } from "@/components/tracks/TrackUsagePanel";
import type { TrackUsageResult } from "@/lib/tracks/findTrackUsage";
import type { TrackAppearance } from "@/lib/types";

const appearance: TrackAppearance = {
  trackId: 96, trackName: "Daytona", seasonName: "2026 Season 4",
  seriesName: "GT Sprint", seriesClass: "Sports Car", weekNumber: 1, raceDate: "2026-11-10",
};
const usage: TrackUsageResult = {
  trackId: 96, trackName: "Daytona",
  currentSeason: [
    appearance,
    { ...appearance, seriesName: "IndyCar", seriesClass: "Formula" },
    { ...appearance, seriesName: "NASCAR", seriesClass: "Oval" },
    { ...appearance, seriesName: "GT Endurance", weekNumber: 2, raceDate: "2026-11-17" },
    { ...appearance, seriesName: "Completed Formula", seriesClass: "Formula", raceDate: "2026-11-03" },
  ],
  history: [
    appearance,
    { ...appearance, seasonName: "2026 Season 3", seriesName: "Past GT" },
    { ...appearance, seasonName: "2027 Season 1", seriesName: "Future GT" },
  ],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-14T12:00:00Z"));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("groups current appearances by category without mixing series", () => {
  render(<TrackUsagePanel usage={usage} seasonName="2026 Season 4" />);
  const sportsCars = screen.getByRole("region", { name: "Sports Car" });
  expect(within(sportsCars).getByText("GT Sprint")).toBeInTheDocument();
  expect(within(sportsCars).getByText("GT Endurance")).toBeInTheDocument();
  expect(within(sportsCars).queryByText("IndyCar")).not.toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Formula" })).getByText("IndyCar")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Oval" })).getByText("NASCAR")).toBeInTheDocument();
});

it("toggles completed weeks while retaining the active week and season history", () => {
  render(<TrackUsagePanel usage={usage} seasonName="2026 Season 4" />);
  const checkbox = screen.getByRole("checkbox", { name: "Include past weeks" });
  expect(checkbox).not.toBeChecked();
  expect(screen.queryByText("Completed Formula")).not.toBeInTheDocument();
  expect(screen.getByText("GT Sprint")).toBeInTheDocument();
  expect(screen.getByText("Past GT")).toBeInTheDocument();
  expect(screen.queryByText("Future GT")).not.toBeInTheDocument();
  expect(screen.getByText("5 total appearances")).toBeInTheDocument();
  fireEvent.click(checkbox);
  expect(screen.getByText("Completed Formula")).toBeInTheDocument();
  expect(screen.getAllByText("GT Sprint")).toHaveLength(1);
  expect(screen.getByText("6 total appearances")).toBeInTheDocument();
  fireEvent.click(checkbox);
  expect(screen.queryByText("Completed Formula")).not.toBeInTheDocument();
  expect(screen.getByText("Past GT")).toBeInTheDocument();
});

it("keeps the toggle available after all current-season weeks have ended", () => {
  vi.setSystemTime(new Date("2026-12-15T12:00:00Z"));
  render(<TrackUsagePanel usage={usage} seasonName="2026 Season 4" />);
  expect(screen.getByText("No upcoming weeks")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Formula" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Include past weeks" }));
  expect(screen.getByText("Completed Formula")).toBeInTheDocument();
});

it("supports a track with no current appearances and translates the toggle", () => {
  render(
    <I18nProvider initialLocale="uk">
      <TrackUsagePanel usage={{ ...usage, currentSeason: [] }} seasonName="2026 Season 4" />
    </I18nProvider>,
  );
  expect(screen.getByText("У поточному сезоні немає використань.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Включати минулі тижні" }));
  expect(screen.getByText("Past GT")).toBeInTheDocument();
  expect(screen.queryByText("GT Sprint")).not.toBeInTheDocument();
});

it("explains when no past seasons are available", () => {
  render(<TrackUsagePanel usage={{ ...usage, history: [appearance] }} seasonName="2026 Season 4" />);
  expect(screen.getByText("No past seasons available.")).toBeInTheDocument();
  expect(screen.getByText("4 total appearances")).toBeInTheDocument();
});
