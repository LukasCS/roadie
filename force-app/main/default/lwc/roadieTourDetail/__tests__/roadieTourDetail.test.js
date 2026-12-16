import { createElement } from "lwc";
import RoadieTourDetail from "c/roadieTourDetail";
import getTourDetail from "@salesforce/apex/TourController.getTourDetail";
import updateShowStatus from "@salesforce/apex/TourController.updateShowStatus";

jest.mock("@salesforce/apex/TourController.getTourDetail", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.updateShowStatus", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.getVenues", () => ({ default: jest.fn(() => Promise.resolve([])) }), {
    virtual: true
});
jest.mock("@salesforce/apex/TourController.createShow", () => ({ default: jest.fn() }), { virtual: true });

const DETAIL = {
    summary: {
        tourId: "a01",
        name: "Salt and Static Tour",
        band: "The Paper Lanterns",
        tourDays: 10,
        showCount: 6,
        cancelledCount: 1,
        daysOff: 5,
        longestRun: 3,
        ticketsSold: 3222,
        capacity: 6100,
        sellThroughPercent: 52.8,
        gross: 78223.75,
        artistPayout: 76039.44,
        expenses: 15150.5,
        net: 60888.94,
        budget: 20000,
        budgetLeft: 4849.5,
        doubleBooked: ["2027-03-05"]
    },
    shows: [
        {
            id: "s1",
            showDate: "2027-03-01",
            status: "Confirmed",
            venue: "Sala Faro",
            city: "Valparaiso",
            country: "Chile",
            capacity: 800,
            ticketsSold: 640,
            ticketPrice: 25,
            guarantee: 12000,
            doorSplit: 85,
            gross: 16000,
            artistPayout: 13600
        },
        {
            id: "s2",
            showDate: "2027-03-07",
            status: "Cancelled",
            venue: "Galpon Sur",
            city: "Concepcion",
            country: "Chile",
            capacity: 900,
            ticketsSold: 700,
            ticketPrice: 28,
            guarantee: 9000,
            doorSplit: 85,
            gross: 19600,
            artistPayout: 16660
        }
    ]
};
const flush = () => new Promise((r) => setTimeout(r, 0));

async function mount() {
    const el = createElement("c-roadie-tour-detail", { is: RoadieTourDetail });
    el.tourId = "a01";
    document.body.appendChild(el);
    await flush();
    return el;
}

describe("c-roadie-tour-detail", () => {
    afterEach(() => {
        while (document.body.firstChild) document.body.removeChild(document.body.firstChild);
        jest.clearAllMocks();
    });

    it("shows the money tiles, the budget and the double-booked date", async () => {
        getTourDetail.mockResolvedValue(DETAIL);
        const el = await mount();
        expect(getTourDetail).toHaveBeenCalledWith({ tourId: "a01" });
        const tile = (k) => el.shadowRoot.querySelector(`[data-tile="${k}"] .value`).textContent;
        expect(tile("gross")).toBe("$78,223.75");
        expect(tile("payout")).toBe("$76,039.44");
        expect(tile("net")).toBe("$60,888.94");
        expect(tile("sell")).toBe("52.8%");
        expect(tile("days")).toBe("6 / 5");
        expect(el.shadowRoot.querySelector('[data-id="budget"]').textContent).toBe(
            "$4,849.50 of the $20,000.00 budget left."
        );
        expect(el.shadowRoot.querySelector('[data-id="conflicts"]').textContent).toBe("Booked twice: Fri, Mar 5, 2027");
    });

    it("lists the shows and greys out cancelled ones", async () => {
        getTourDetail.mockResolvedValue(DETAIL);
        const el = await mount();
        const rows = el.shadowRoot.querySelectorAll("tbody tr");
        expect(rows).toHaveLength(2);
        expect(rows[0].textContent).toContain("$12,000.00 vs 85%");
        expect(rows[1].className).toBe("cancelled");
        expect(rows[0].querySelector(".bar span").style.width).toBe("80%");
    });

    it("saves a new status and shows the error the server sends back", async () => {
        getTourDetail.mockResolvedValue(DETAIL);
        updateShowStatus.mockRejectedValue({ body: { message: "This tour already has a show on that date." } });
        const el = await mount();
        const select = el.shadowRoot.querySelectorAll("select")[1];
        select.value = "Confirmed";
        select.dispatchEvent(new CustomEvent("change"));
        await flush();
        expect(updateShowStatus).toHaveBeenCalledWith({ showId: "s2", status: "Confirmed" });
        expect(el.shadowRoot.querySelector('[data-id="row-error"]').textContent).toBe(
            "This tour already has a show on that date."
        );
        expect(getTourDetail).toHaveBeenCalledTimes(2);
    });

    it("reports a tour that cannot be loaded and accepts recordId on a record page", async () => {
        getTourDetail.mockRejectedValue({ body: { message: "That tour was not found." } });
        const el = createElement("c-roadie-tour-detail", { is: RoadieTourDetail });
        el.recordId = "a09";
        document.body.appendChild(el);
        await flush();
        expect(getTourDetail).toHaveBeenCalledWith({ tourId: "a09" });
        expect(el.shadowRoot.querySelector(".error").textContent).toBe("That tour was not found.");
    });

    it("shows over budget in red", async () => {
        getTourDetail.mockResolvedValue({ ...DETAIL, summary: { ...DETAIL.summary, budgetLeft: -250, net: -10 } });
        const el = await mount();
        const budget = el.shadowRoot.querySelector('[data-id="budget"]');
        expect(budget.textContent).toBe("Over budget by $250.00 (budget $20,000.00).");
        expect(budget.className).toBe("budget bad");
        expect(el.shadowRoot.querySelector('[data-tile="net"]').className).toBe("tile bad");
    });
});
