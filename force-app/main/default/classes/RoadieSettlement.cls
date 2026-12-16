/**
 * Money for one show. A versus deal pays the band the larger of its guarantee and its share of the
 * ticket revenue (the door split). Empty values count as zero.
 */
public with sharing class RoadieSettlement {
    public static Decimal gross(Decimal ticketPrice, Decimal ticketsSold) {
        return (nz(ticketPrice) * nz(ticketsSold)).setScale(2, RoundingMode.HALF_UP);
    }

    public static Decimal artistPayout(Decimal guarantee, Decimal grossRevenue, Decimal doorSplitPercent) {
        Decimal share = (nz(grossRevenue) * nz(doorSplitPercent) / 100).setScale(2, RoundingMode.HALF_UP);
        Decimal fee = nz(guarantee).setScale(2, RoundingMode.HALF_UP);
        return share > fee ? share : fee;
    }

    public static Decimal artistPayout(Show__c show) {
        return artistPayout(show.Guarantee__c, gross(show.Ticket_Price__c, show.Tickets_Sold__c), show.Door_Split__c);
    }

    public static Decimal nz(Decimal value) {
        return value == null ? 0 : value;
    }
}
