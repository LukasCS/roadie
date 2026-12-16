import { LightningElement, api } from "lwc";
import getVenues from "@salesforce/apex/TourController.getVenues";
import createShow from "@salesforce/apex/TourController.createShow";
import { errorMessage, formatNumber } from "c/roadieFormat";

// Values the form starts with; they match the value attributes in the template.
const START_VALUES = { venue: "", date: "", guarantee: "5000", price: "25", split: "85" };

export default class RoadieShowForm extends LightningElement {
    _tourId;
    venues = [];
    error = "";
    message = "";
    saving = false;

    @api
    get tourId() {
        return this._tourId;
    }
    set tourId(value) {
        // The board keeps one form and swaps the tour; start the form fresh for the new tour.
        if (this._tourId && value !== this._tourId) {
            this.error = "";
            this.message = "";
            Object.entries(START_VALUES).forEach(([name, start]) => {
                const field = this.template.querySelector(`[data-field="${name}"]`);
                if (field) {
                    field.value = start;
                }
            });
        }
        this._tourId = value;
    }

    connectedCallback() {
        getVenues()
            .then((venues) => {
                this.venues = venues.map((v) => ({
                    id: v.Id,
                    label: `${v.Name}, ${v.City__c} (${formatNumber(v.Capacity__c)})`
                }));
            })
            .catch((e) => {
                this.error = errorMessage(e);
            });
    }

    value(name) {
        return this.template.querySelector(`[data-field="${name}"]`).value;
    }

    number(name) {
        const v = this.value(name);
        return v === "" || v === undefined ? null : Number(v);
    }

    async handleSubmit(event) {
        event.preventDefault();
        this.error = "";
        this.message = "";
        const venueId = this.value("venue");
        const showDate = this.value("date");
        if (!venueId || !showDate) {
            this.error = "Choose a venue and a date.";
            return;
        }
        this.saving = true;
        try {
            const id = await createShow({
                tourId: this.tourId,
                venueId,
                showDate,
                guarantee: this.number("guarantee"),
                ticketPrice: this.number("price"),
                doorSplit: this.number("split")
            });
            this.message = `Show added on ${showDate} as a hold.`;
            this.dispatchEvent(new CustomEvent("created", { detail: { id } }));
        } catch (e) {
            this.error = errorMessage(e);
        }
        this.saving = false;
    }
}
