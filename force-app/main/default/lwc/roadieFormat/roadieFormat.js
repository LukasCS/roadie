// Formatting shared by the Roadie components. Amounts are US dollars.
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatMoney(value) {
    return money.format(Number(value || 0));
}

export function formatNumber(value) {
    return whole.format(Number(value || 0));
}

// Dates arrive from Apex as "YYYY-MM-DD"; read them as calendar dates, never as UTC midnight.
export function formatDate(value) {
    if (!value) {
        return "";
    }
    const [y, m, d] = String(value).split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export function errorMessage(error) {
    if (!error) {
        return "";
    }
    if (error.body && error.body.message) {
        return error.body.message;
    }
    return error.message || String(error);
}
