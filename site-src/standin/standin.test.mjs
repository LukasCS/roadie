// Checks the JavaScript stand-in against the same cases as the Apex tests (RoadieCases.json) and against
// the trigger rules that ShowTriggerHandlerTest and TourControllerTest check in Apex.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { artistPayout, gross, roundHalfUp, summarize } from "./logic.mjs";
import { call, reset, DOUBLE_BOOKED, OUTSIDE_TOUR } from "./apex.mjs";

const cases = JSON.parse(
    readFileSync(new URL("../../force-app/main/default/staticresources/RoadieCases.json", import.meta.url))
);

test("settlement cases from RoadieCases.json", () => {
    for (const c of cases.settlement) {
        const g = gross(c.ticketPrice, c.ticketsSold);
        assert.equal(g, c.gross, `${c.label}: gross`);
        assert.equal(artistPayout(c.guarantee, g, c.doorSplit), c.artistPayout, `${c.label}: payout`);
    }
});

test("tour summary case from RoadieCases.json", () => {
    const t = cases.tour;
    const sum = summarize(t, t.shows, t.expenses);
    for (const [k, v] of Object.entries(t.expected)) assert.deepEqual(sum[k], v, k);
});

test("half-up rounding like Decimal.setScale(2, RoundingMode.HALF_UP)", () => {
    assert.equal(roundHalfUp(0.025), 0.03);
    assert.equal(roundHalfUp(16858.125), 16858.13);
    assert.equal(roundHalfUp(52.8196, 1), 52.8);
    assert.equal(roundHalfUp(-1.005), -1.01);
});

test("stand-in controller keeps the trigger rules", async () => {
    reset();
    await assert.rejects(call("TourController.createShow", { tourId: "a01", venueId: "v04", showDate: "2027-03-02" }), {
        body: { message: DOUBLE_BOOKED }
    });
    await assert.rejects(call("TourController.createShow", { tourId: "a01", venueId: "v04", showDate: "2027-04-01" }), {
        body: { message: OUTSIDE_TOUR }
    });
    await assert.rejects(call("TourController.createShow", { tourId: "a01" }), {
        body: { message: "Choose a venue and a date." }
    });
    const id = await call("TourController.createShow", {
        tourId: "a01",
        venueId: "v04",
        showDate: "2027-03-07",
        guarantee: 8000,
        ticketPrice: 35,
        doorSplit: 80
    });
    const d = await call("TourController.getTourDetail", { tourId: "a01" });
    assert.equal(d.shows.find((s) => s.id === id).status, "Hold");
    assert.equal(d.summary.showCount, 6);
    await assert.rejects(call("TourController.updateShowStatus", { showId: "s05", status: "Confirmed" }), {
        body: { message: DOUBLE_BOOKED }
    });
    await assert.rejects(call("TourController.updateShowStatus", { showId: "s05", status: "Postponed" }), {
        body: { message: "Unknown show status: Postponed" }
    });
    await call("TourController.updateShowStatus", { showId: id, status: "Cancelled" });
    await call("TourController.updateShowStatus", { showId: "s05", status: "Confirmed" });
});

test("seed tour a01 matches the hand-worked numbers in the README", async () => {
    reset();
    const { summary: s } = await call("TourController.getTourDetail", { tourId: "a01" });
    assert.deepEqual(
        [s.showCount, s.cancelledCount, s.ticketsSold, s.capacity, s.sellThroughPercent],
        [5, 1, 3222, 4100, 78.6]
    );
    assert.deepEqual(
        [s.gross, s.artistPayout, s.expenses, s.net, s.budgetLeft],
        [78223.75, 68039.44, 15150.5, 52888.94, 4849.5]
    );
    assert.deepEqual([s.daysOff, s.longestRun, s.doubleBooked.length], [5, 3, 0]);
    const { summary: w } = await call("TourController.getTourDetail", { tourId: "a02" });
    assert.equal(w.budgetLeft, -600);
});
