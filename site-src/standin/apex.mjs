// Stand-in for TourController and ShowTrigger on the static page: the same method names, arguments,
// return shapes and error messages, over an in-memory copy of invented data. Nothing is sent anywhere.
import { artistPayout, gross, summarize } from "./logic.mjs";
import seed from "./seed.mjs";

export const OUTSIDE_TOUR = "The show date is outside the tour dates.";
export const DOUBLE_BOOKED = "This tour already has a show on that date.";
export const OVER_CAPACITY = "Tickets sold is more than the venue capacity.";
const STATUSES = ["Hold", "Confirmed", "Played", "Cancelled"];

let db;
let nextId;
export function reset(data = seed) {
    db = JSON.parse(JSON.stringify(data));
    nextId = 1000;
}
reset();

const fail = (message) => Promise.reject({ body: { message } });
const clone = (x) => JSON.parse(JSON.stringify(x));

// ShowTriggerHandler.beforeSave for one record; returns an error message or null.
function trigger(show) {
    const tour = db.tours.find((t) => t.Id === show.tourId);
    if (tour && (show.showDate < tour.Start_Date__c || show.showDate > tour.End_Date__c)) return OUTSIDE_TOUR;
    if (show.status !== "Cancelled") {
        const clash = db.shows.some(
            (o) =>
                o.tourId === show.tourId && o.id !== show.id && o.status !== "Cancelled" && o.showDate === show.showDate
        );
        if (clash) return DOUBLE_BOOKED;
    }
    const venue = db.venues.find((v) => v.Id === show.venueId);
    if (venue && venue.Capacity__c != null && (show.ticketsSold || 0) > venue.Capacity__c) return OVER_CAPACITY;
    return null;
}

function row(s) {
    const v = db.venues.find((x) => x.Id === s.venueId) || {};
    const g = gross(s.ticketPrice, s.ticketsSold);
    return {
        id: s.id,
        showDate: s.showDate,
        status: s.status,
        venue: v.Name,
        city: v.City__c,
        country: v.Country__c,
        capacity: v.Capacity__c,
        ticketsSold: s.ticketsSold || 0,
        ticketPrice: s.ticketPrice || 0,
        guarantee: s.guarantee || 0,
        doorSplit: s.doorSplit || 0,
        gross: g,
        artistPayout: artistPayout(s.guarantee, g, s.doorSplit)
    };
}

export const methods = {
    "TourController.getTours": () =>
        Promise.resolve(clone([...db.tours].sort((a, b) => (b.Start_Date__c > a.Start_Date__c ? 1 : -1)))),
    "TourController.getVenues": () =>
        Promise.resolve(
            clone(
                [...db.venues].sort((a, b) =>
                    (a.Country__c + a.City__c + a.Name).localeCompare(b.Country__c + b.City__c + b.Name)
                )
            )
        ),
    "TourController.getTourDetail": ({ tourId }) => {
        const t = db.tours.find((x) => x.Id === tourId);
        if (!t) return fail("That tour was not found.");
        const shows = db.shows
            .filter((s) => s.tourId === tourId)
            .sort((a, b) => a.showDate.localeCompare(b.showDate) || a.id.localeCompare(b.id));
        const rows = shows.map(row);
        const summary = summarize(
            {
                id: t.Id,
                name: t.Name,
                band: t.Band__c,
                status: t.Status__c,
                startDate: t.Start_Date__c,
                endDate: t.End_Date__c,
                budget: t.Budget__c
            },
            rows,
            db.expenses.filter((e) => e.tourId === tourId).map((e) => e.amount)
        );
        return Promise.resolve(clone({ summary, shows: rows }));
    },
    "TourController.createShow": ({ tourId, venueId, showDate, guarantee, ticketPrice, doorSplit }) => {
        if (!tourId || !venueId || !showDate) return fail("Choose a venue and a date.");
        const show = {
            id: `s${nextId++}`,
            tourId,
            venueId,
            showDate,
            status: "Hold",
            guarantee,
            ticketPrice,
            doorSplit,
            ticketsSold: 0
        };
        const error = trigger(show);
        if (error) return fail(error);
        db.shows.push(show);
        return Promise.resolve(show.id);
    },
    "TourController.updateShowStatus": ({ showId, status }) => {
        if (!STATUSES.includes(status)) return fail(`Unknown show status: ${status}`);
        const show = db.shows.find((s) => s.id === showId);
        const error = trigger({ ...show, status });
        if (error) return fail(error);
        show.status = status;
        return Promise.resolve(null);
    }
};

export function call(name, params) {
    const m = methods[name];
    return m ? m(params || {}) : fail(`No stand-in for ${name}`);
}
