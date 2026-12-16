import { LightningElement } from "lwc";
import getTours from "@salesforce/apex/TourController.getTours";
import { formatDate, formatMoney, errorMessage } from "c/roadieFormat";

export default class RoadieBoard extends LightningElement {
    tours = [];
    selectedId;
    error = "";
    loading = true;

    connectedCallback() {
        this.load();
    }

    async load() {
        this.loading = true;
        try {
            const tours = await getTours();
            this.tours = tours.map((t) => ({
                ...t,
                dates: `${formatDate(t.Start_Date__c)} to ${formatDate(t.End_Date__c)}`,
                budget: formatMoney(t.Budget__c),
                statusClass: `status status-${(t.Status__c || "").toLowerCase().replace(/\s+/g, "-")}`
            }));
            if (!this.selectedId && this.tours.length) {
                this.selectedId = this.tours[0].Id;
            }
            this.error = "";
        } catch (e) {
            this.error = errorMessage(e);
        }
        this.loading = false;
    }

    get cards() {
        return this.tours.map((t) => ({ ...t, cardClass: t.Id === this.selectedId ? "card selected" : "card" }));
    }

    get hasTours() {
        return this.tours.length > 0;
    }

    get showEmpty() {
        return !this.loading && !this.error && this.tours.length === 0;
    }

    handleSelect(event) {
        this.selectedId = event.currentTarget.dataset.id;
    }
}
