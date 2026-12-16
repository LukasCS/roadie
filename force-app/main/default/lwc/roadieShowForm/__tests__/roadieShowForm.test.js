import { createElement } from "lwc";
import RoadieShowForm from "c/roadieShowForm";
import getVenues from "@salesforce/apex/TourController.getVenues";
import createShow from "@salesforce/apex/TourController.createShow";

jest.mock("@salesforce/apex/TourController.getVenues", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.createShow", () => ({ default: jest.fn() }), { virtual: true });

const flush = () => new Promise((r) => setTimeout(r, 0));

async function mount() {
    getVenues.mockResolvedValue([
        { Id: "v1", Name: "Sala Faro", City__c: "Valparaiso", Country__c: "Chile", Capacity__c: 800 }
    ]);
    const el = createElement("c-roadie-show-form", { is: RoadieShowForm });
    el.tourId = "a01";
    document.body.appendChild(el);
    await flush();
    return el;
}

function fill(el, venue, date) {
    el.shadowRoot.querySelector('[data-field="venue"]').value = venue;
    el.shadowRoot.querySelector('[data-field="date"]').value = date;
}

function submit(el) {
    el.shadowRoot.querySelector("form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));
    return flush();
}

describe("c-roadie-show-form", () => {
    afterEach(() => {
        while (document.body.firstChild) document.body.removeChild(document.body.firstChild);
        jest.clearAllMocks();
    });

    it("lists the venues with city and capacity", async () => {
        const el = await mount();
        const options = el.shadowRoot.querySelectorAll('[data-field="venue"] option');
        expect(options).toHaveLength(2);
        expect(options[1].textContent).toBe("Sala Faro, Valparaiso (800)");
    });

    it("asks for a venue and a date before calling the server", async () => {
        const el = await mount();
        await submit(el);
        expect(createShow).not.toHaveBeenCalled();
        expect(el.shadowRoot.querySelector('[data-id="form-error"]').textContent).toBe("Choose a venue and a date.");
    });

    it("creates the show and tells the parent", async () => {
        createShow.mockResolvedValue("s9");
        const el = await mount();
        const created = jest.fn();
        el.addEventListener("created", created);
        fill(el, "v1", "2027-03-04");
        await submit(el);
        expect(createShow).toHaveBeenCalledWith({
            tourId: "a01",
            venueId: "v1",
            showDate: "2027-03-04",
            guarantee: 5000,
            ticketPrice: 25,
            doorSplit: 85
        });
        expect(created).toHaveBeenCalledTimes(1);
        expect(created.mock.calls[0][0].detail).toEqual({ id: "s9" });
        expect(el.shadowRoot.querySelector('[data-id="form-ok"]').textContent).toBe(
            "Show added on 2027-03-04 as a hold."
        );
    });

    it("shows the double-booking message from the trigger", async () => {
        createShow.mockRejectedValue({ body: { message: "This tour already has a show on that date." } });
        const el = await mount();
        fill(el, "v1", "2027-03-01");
        await submit(el);
        expect(el.shadowRoot.querySelector('[data-id="form-error"]').textContent).toBe(
            "This tour already has a show on that date."
        );
    });

    it("starts fresh when the board switches to another tour", async () => {
        createShow.mockResolvedValue("s9");
        const el = await mount();
        fill(el, "v1", "2027-03-04");
        await submit(el);
        el.tourId = "a02";
        await flush();
        expect(el.shadowRoot.querySelector('[data-id="form-ok"]')).toBeNull();
        expect(el.shadowRoot.querySelector('[data-field="venue"]').value).toBe("");
        expect(el.shadowRoot.querySelector('[data-field="date"]').value).toBe("");
        expect(el.shadowRoot.querySelector('[data-field="guarantee"]').value).toBe("5000");
    });

    it("shows an error when venues cannot be loaded", async () => {
        getVenues.mockRejectedValue(new Error("offline"));
        const el = createElement("c-roadie-show-form", { is: RoadieShowForm });
        document.body.appendChild(el);
        await flush();
        expect(el.shadowRoot.querySelector('[data-id="form-error"]').textContent).toBe("offline");
    });
});
