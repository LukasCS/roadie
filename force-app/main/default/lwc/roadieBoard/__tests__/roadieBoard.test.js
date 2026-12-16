import { createElement } from "lwc";
import RoadieBoard from "c/roadieBoard";
import getTours from "@salesforce/apex/TourController.getTours";
import getTourDetail from "@salesforce/apex/TourController.getTourDetail";

jest.mock("@salesforce/apex/TourController.getTours", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.getTourDetail", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.getVenues", () => ({ default: jest.fn(() => Promise.resolve([])) }), {
    virtual: true
});
jest.mock("@salesforce/apex/TourController.updateShowStatus", () => ({ default: jest.fn() }), { virtual: true });
jest.mock("@salesforce/apex/TourController.createShow", () => ({ default: jest.fn() }), { virtual: true });

const TOURS = [
    {
        Id: "a01",
        Name: "Salt and Static Tour",
        Band__c: "The Paper Lanterns",
        Status__c: "Confirmed",
        Start_Date__c: "2027-03-01",
        End_Date__c: "2027-03-10",
        Budget__c: 20000
    },
    {
        Id: "a02",
        Name: "Winter Coast Run",
        Band__c: "Cobalt Orchard",
        Status__c: "On Tour",
        Start_Date__c: "2027-01-10",
        End_Date__c: "2027-01-20",
        Budget__c: 9000
    }
];
const flush = () => new Promise((r) => setTimeout(r, 0));

describe("c-roadie-board", () => {
    afterEach(() => {
        while (document.body.firstChild) document.body.removeChild(document.body.firstChild);
        jest.clearAllMocks();
    });

    it("lists the tours and selects the first one", async () => {
        getTours.mockResolvedValue(TOURS);
        getTourDetail.mockRejectedValue({ body: { message: "not needed here" } });
        const el = createElement("c-roadie-board", { is: RoadieBoard });
        document.body.appendChild(el);
        await flush();
        const cards = el.shadowRoot.querySelectorAll("button.card");
        expect(cards).toHaveLength(2);
        expect(cards[0].className).toContain("selected");
        expect(cards[1].querySelector(".status").textContent).toBe("On Tour");
        expect(cards[1].querySelector(".status").className).toContain("status-on-tour");
        expect(el.shadowRoot.querySelector("c-roadie-tour-detail").tourId).toBe("a01");
    });

    it("switches the detail panel when another tour is clicked", async () => {
        getTours.mockResolvedValue(TOURS);
        getTourDetail.mockRejectedValue({ body: { message: "x" } });
        const el = createElement("c-roadie-board", { is: RoadieBoard });
        document.body.appendChild(el);
        await flush();
        el.shadowRoot.querySelectorAll("button.card")[1].click();
        await flush();
        expect(el.shadowRoot.querySelector("c-roadie-tour-detail").tourId).toBe("a02");
        expect(el.shadowRoot.querySelectorAll("button.card")[1].className).toContain("selected");
    });

    it("shows an empty message and an error message", async () => {
        getTours.mockResolvedValue([]);
        const el = createElement("c-roadie-board", { is: RoadieBoard });
        document.body.appendChild(el);
        await flush();
        expect(el.shadowRoot.querySelector(".empty")).not.toBeNull();

        getTours.mockRejectedValue({ body: { message: "Insufficient access" } });
        const el2 = createElement("c-roadie-board", { is: RoadieBoard });
        document.body.appendChild(el2);
        await flush();
        expect(el2.shadowRoot.querySelector(".error").textContent).toBe("Insufficient access");
    });
});
