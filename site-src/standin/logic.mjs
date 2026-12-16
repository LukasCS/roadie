// JavaScript copy of RoadieSettlement and TourService.summarize (force-app/main/default/classes), used only
// by the static page. standin.test.mjs checks it against the same RoadieCases.json the Apex tests use.

const nz = (v) => (v === null || v === undefined ? 0 : Number(v));

// Decimal.setScale(n, RoundingMode.HALF_UP), done on the decimal string so 0.025 rounds to 0.03.
export function roundHalfUp(value, places = 2) {
    const n = Number(value);
    const sign = n < 0 ? -1 : 1;
    const [whole, frac = ""] = Math.abs(n).toFixed(12).split(".");
    const kept = frac.slice(0, places).padEnd(places, "0");
    let scaled = BigInt(whole + kept);
    if (Number(frac[places] || 0) >= 5) scaled += 1n;
    return (sign * Number(scaled)) / 10 ** places;
}

export function gross(ticketPrice, ticketsSold) {
    return roundHalfUp(nz(ticketPrice) * nz(ticketsSold));
}

export function artistPayout(guarantee, grossRevenue, doorSplit) {
    const share = roundHalfUp((nz(grossRevenue) * nz(doorSplit)) / 100);
    const fee = roundHalfUp(nz(guarantee));
    return share > fee ? share : fee;
}

const day = (iso) => Math.round(Date.UTC(...iso.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))) / 86400000);

// tour: {name, band, status, startDate, endDate, budget}; shows: [{showDate, status, capacity, ticketPrice,
// ticketsSold, guarantee, doorSplit}]; expenses: [amount]
export function summarize(tour, shows, expenses) {
    const sum = {
        tourId: tour.id,
        name: tour.name,
        band: tour.band,
        status: tour.status,
        startDate: tour.startDate,
        endDate: tour.endDate,
        tourDays: day(tour.endDate) - day(tour.startDate) + 1,
        showCount: 0,
        cancelledCount: 0,
        ticketsSold: 0,
        capacity: 0,
        gross: 0,
        artistPayout: 0,
        expenses: 0,
        doubleBooked: []
    };
    const perDate = new Map();
    for (const s of shows) {
        if (s.status === "Cancelled") {
            sum.cancelledCount++;
            continue;
        }
        sum.showCount++;
        sum.ticketsSold += nz(s.ticketsSold);
        sum.capacity += nz(s.capacity);
        const g = gross(s.ticketPrice, s.ticketsSold);
        sum.gross = roundHalfUp(sum.gross + g);
        sum.artistPayout = roundHalfUp(sum.artistPayout + artistPayout(s.guarantee, g, s.doorSplit));
        perDate.set(s.showDate, (perDate.get(s.showDate) || 0) + 1);
    }
    for (const a of expenses) sum.expenses = roundHalfUp(sum.expenses + nz(a));

    const dates = [...perDate.keys()].sort();
    let run = 0,
        best = 0,
        previous = null,
        inTour = 0;
    for (const d of dates) {
        if (perDate.get(d) > 1) sum.doubleBooked.push(d);
        if (d >= tour.startDate && d <= tour.endDate) inTour++;
        run = previous !== null && day(previous) + 1 === day(d) ? run + 1 : 1;
        best = Math.max(best, run);
        previous = d;
    }
    sum.longestRun = best;
    sum.daysOff = sum.tourDays - inTour;
    sum.sellThroughPercent = sum.capacity === 0 ? 0 : roundHalfUp((100 * sum.ticketsSold) / sum.capacity, 1);
    sum.net = roundHalfUp(sum.artistPayout - sum.expenses);
    sum.budget = nz(tour.budget);
    sum.budgetLeft = roundHalfUp(sum.budget - sum.expenses);
    return sum;
}
