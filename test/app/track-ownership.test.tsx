import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import TrackPage from "@/app/tracks/[trackId]/page";

const mocks = vi.hoisted(() => ({
  user: vi.fn(), owned: vi.fn(), refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }), usePathname: () => "/tracks/10" }));
vi.mock("@/lib/supabase/auth", () => ({ getCurrentUser: mocks.user }));
vi.mock("@/lib/db/preferences", () => ({ getOwnedTrackIds: mocks.owned }));
vi.mock("@/components/auth/HeaderAuth", () => ({ HeaderAuth: async () => null }));
vi.mock("@/lib/data/preparedData", () => ({
  getLatestPreparedData: async () => ({
    season: { seasonSlug: "2026-season-4", seasonName: "2026 Season 4", series: [] },
    tracksIndex: { tracks: [{ trackId: 10, trackName: "Spa", seasonName: "2026 Season 3", seriesName: "GT3", seriesClass: "Sports Car", weekNumber: 1, raceDate: "2026-09-15" }] },
  }),
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

async function renderTrack(owned: boolean, authenticated = true) {
  mocks.user.mockResolvedValue(authenticated ? { id: "user-1" } : null);
  mocks.owned.mockResolvedValue(owned ? [10] : []);
  render(await TrackPage({ params: Promise.resolve({ trackId: "10" }) }));
}

it.each([false, true])("saves a track ownership change from %s and refreshes navigation", async owned => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  await renderTrack(owned);
  const checkbox = screen.getByRole("checkbox", { name: "Mark Spa as owned" });
  expect(checkbox).toHaveAttribute("aria-checked", String(owned));
  fireEvent.click(checkbox);
  await waitFor(() => expect(checkbox).toHaveAttribute("aria-checked", String(!owned)));
  expect(fetch).toHaveBeenCalledWith("/api/owned-tracks", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackId: 10, owned: !owned }),
  });
  expect(mocks.refresh).toHaveBeenCalledOnce();
});

it.each(["server", "network"])("keeps the saved value and allows retry after a %s error", async failure => {
  vi.stubGlobal("fetch", failure === "server"
    ? vi.fn().mockResolvedValue(new Response(null, { status: 500 }))
    : vi.fn().mockRejectedValue(new Error("Offline")));
  await renderTrack(true);
  const checkbox = screen.getByRole("checkbox", { name: "Mark Spa as owned" });
  fireEvent.click(checkbox);
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Could not save account preference."));
  expect(checkbox).toBeChecked();
  expect(checkbox).toBeEnabled();
  expect(mocks.refresh).not.toHaveBeenCalled();
});

it("hides ownership editing for guests", async () => {
  await renderTrack(false, false);
  expect(screen.queryByRole("checkbox", { name: "Mark Spa as owned" })).not.toBeInTheDocument();
  expect(mocks.owned).not.toHaveBeenCalled();
});
