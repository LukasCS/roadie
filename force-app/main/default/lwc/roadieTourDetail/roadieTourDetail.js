import { LightningElement, api } from "lwc";
import getTourDetail from "@salesforce/apex/TourController.getTourDetail";
import updateShowStatus from "@salesforce/apex/TourController.updateShowStatus";
import { formatDate, formatMoney, formatNumber, errorMessage } from "c/roadieFormat";

const STATUSES = ["Hold", "Confirmed", "Played", "Cancelled"];

export default class RoadieTourDetail extends LightningElement {
    _tourId;
    detail;
    error = "";
    rowError = "";

    @api
    get tourId() {
        return this._tourId;
    }
    set tourId(value) {
        this._tourId = value;
        if (value) {
            this.load();
        }
    }

    // On a Tour record page Salesforce sets recordId; the board sets tourId.
    @api
    get recordId() {
        return this._tourId;
    }
    set recordId(value) {
        this.tourId = value;
    }

    @api
    async load() {
        try {
            this.detail = await getTourDetail({ tourId: this._tourId });
            this.error = "";
        } catch (e) {
            this.detail = undefined;
            this.error = errorMessage(e);
        }
    }

    get ready() {
        return Boolean(this.detail);
    }

    get summary() {
        return this.detail.summary;
    }

    get tiles() {
        const s = this.summary;
        return [
            { key: "gross", label: "Ticket revenue", value: formatMoney(s.gross) },
            { key: "payout", label: "Band's payout", value: formatMoney(s.artistPayout) },
            { key: "expenses", label: "Expenses", value: formatMoney(s.expenses) },
            {
                key: "net",
                label: "Net for the band",
                value: formatMoney(s.net),
                tone: s.net < 0 ? "tile bad" : "tile good"
            },
            {
                key: "sell",
                label: "Tickets sold",
                value: `${s.sellThroughPercent}%`,
                note: `${formatNumber(s.ticketsSold)} of ${formatNumber(s.capacity)}`
            },
            {
                key: "days",
                label: "Shows / days off",
                value: `${s.showCount} / ${s.daysOff}`,
                note: `longest run ${s.longestRun} ${s.longestRun === 1 ? "night" : "nights"}`
            }
        ].map((t) => ({ tone: "tile", note: "", ...t }));
    }

    get budgetText() {
        const s = this.summary;
        return s.budgetLeft < 0
            ? `Over budget by ${formatMoney(-s.budgetLeft)} (budget ${formatMoney(s.budget)}).`
            : `${formatMoney(s.budgetLeft)} of the ${formatMoney(s.budget)} budget left.`;
    }

    get budgetClass() {
        return this.summary.budgetLeft < 0 ? "budget bad" : "budget";
    }

    get conflicts() {
        return (this.summary.doubleBooked || []).map(formatDate).join(", ");
    }

    get rows() {
        return this.detail.shows.map((r) => {
            const pct = r.capacity ? Math.min(100, Math.round((100 * r.ticketsSold) / r.capacity)) : 0;
            return {
                ...r,
                date: formatDate(r.showDate),
                place: `${r.city}, ${r.country}`,
                sold: `${formatNumber(r.ticketsSold)} / ${formatNumber(r.capacity)}`,
                barStyle: `width: ${pct}%`,
                grossText: formatMoney(r.gross),
                payoutText: formatMoney(r.artistPayout),
                deal: `${formatMoney(r.guarantee)} vs ${r.doorSplit}%`,
                rowClass: r.status === "Cancelled" ? "cancelled" : "",
                options: STATUSES.map((s) => ({ value: s, label: s, selected: s === r.status }))
            };
        });
    }

    get hasShows() {
        return this.detail.shows.length > 0;
    }

    async handleStatus(event) {
        const showId = event.target.dataset.id;
        try {
            await updateShowStatus({ showId, status: event.target.value });
            this.rowError = "";
        } catch (e) {
            this.rowError = errorMessage(e);
        }
        await this.load();
    }

    handleCreated() {
        this.load();
    }
}
