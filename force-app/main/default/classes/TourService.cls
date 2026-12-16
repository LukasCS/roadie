/**
 * The numbers a tour manager looks at: money in and out, ticket sales, days off, and dates that are
 * booked twice. summarize() is a pure function so it can be tested without data in the org.
 */
public with sharing class TourService {
    public static final String CANCELLED = 'Cancelled';

    public class TourSummary {
        @AuraEnabled public Id tourId;
        @AuraEnabled public String name;
        @AuraEnabled public String band;
        @AuraEnabled public String status;
        @AuraEnabled public Date startDate;
        @AuraEnabled public Date endDate;
        @AuraEnabled public Integer tourDays;
        @AuraEnabled public Integer showCount;
        @AuraEnabled public Integer cancelledCount;
        @AuraEnabled public Integer daysOff;
        @AuraEnabled public Integer longestRun;
        @AuraEnabled public Decimal ticketsSold;
        @AuraEnabled public Decimal capacity;
        @AuraEnabled public Decimal sellThroughPercent;
        @AuraEnabled public Decimal gross;
        @AuraEnabled public Decimal artistPayout;
        @AuraEnabled public Decimal expenses;
        @AuraEnabled public Decimal net;
        @AuraEnabled public Decimal budget;
        @AuraEnabled public Decimal budgetLeft;
        @AuraEnabled public List<Date> doubleBooked;
    }

    public class ShowRow {
        @AuraEnabled public Id id;
        @AuraEnabled public Date showDate;
        @AuraEnabled public String status;
        @AuraEnabled public String venue;
        @AuraEnabled public String city;
        @AuraEnabled public String country;
        @AuraEnabled public Decimal capacity;
        @AuraEnabled public Decimal ticketsSold;
        @AuraEnabled public Decimal ticketPrice;
        @AuraEnabled public Decimal guarantee;
        @AuraEnabled public Decimal doorSplit;
        @AuraEnabled public Decimal gross;
        @AuraEnabled public Decimal artistPayout;
    }

    public class TourDetail {
        @AuraEnabled public TourSummary summary;
        @AuraEnabled public List<ShowRow> shows;
    }

    public static TourDetail getDetail(Id tourId) {
        Tour__c tour = [
            SELECT Id, Name, Band__c, Status__c, Start_Date__c, End_Date__c, Budget__c
            FROM Tour__c WHERE Id = :tourId
        ];
        List<Show__c> shows = [
            SELECT Id, Show_Date__c, Status__c, Guarantee__c, Ticket_Price__c, Tickets_Sold__c, Door_Split__c,
                   Venue__r.Name, Venue__r.City__c, Venue__r.Country__c, Venue__r.Capacity__c
            FROM Show__c WHERE Tour__c = :tourId ORDER BY Show_Date__c, Name
        ];
        List<Tour_Expense__c> expenses = [SELECT Amount__c FROM Tour_Expense__c WHERE Tour__c = :tourId];
        TourDetail detail = new TourDetail();
        detail.summary = summarize(tour, shows, expenses);
        detail.shows = new List<ShowRow>();
        for (Show__c s : shows) {
            detail.shows.add(toRow(s));
        }
        return detail;
    }

    public static ShowRow toRow(Show__c s) {
        ShowRow row = new ShowRow();
        row.id = s.Id;
        row.showDate = s.Show_Date__c;
        row.status = s.Status__c;
        row.venue = s.Venue__r == null ? null : s.Venue__r.Name;
        row.city = s.Venue__r == null ? null : s.Venue__r.City__c;
        row.country = s.Venue__r == null ? null : s.Venue__r.Country__c;
        row.capacity = s.Venue__r == null ? null : s.Venue__r.Capacity__c;
        row.ticketsSold = RoadieSettlement.nz(s.Tickets_Sold__c);
        row.ticketPrice = RoadieSettlement.nz(s.Ticket_Price__c);
        row.guarantee = RoadieSettlement.nz(s.Guarantee__c);
        row.doorSplit = RoadieSettlement.nz(s.Door_Split__c);
        row.gross = RoadieSettlement.gross(s.Ticket_Price__c, s.Tickets_Sold__c);
        row.artistPayout = RoadieSettlement.artistPayout(s);
        return row;
    }

    public static TourSummary summarize(Tour__c tour, List<Show__c> shows, List<Tour_Expense__c> expenses) {
        TourSummary sum = new TourSummary();
        sum.tourId = tour.Id;
        sum.name = tour.Name;
        sum.band = tour.Band__c;
        sum.status = tour.Status__c;
        sum.startDate = tour.Start_Date__c;
        sum.endDate = tour.End_Date__c;
        sum.tourDays = tour.Start_Date__c.daysBetween(tour.End_Date__c) + 1;
        sum.showCount = 0;
        sum.cancelledCount = 0;
        sum.ticketsSold = 0;
        sum.capacity = 0;
        sum.gross = 0;
        sum.artistPayout = 0;
        sum.expenses = 0;
        sum.doubleBooked = new List<Date>();

        Map<Date, Integer> showsPerDate = new Map<Date, Integer>();
        for (Show__c s : shows) {
            if (s.Status__c == CANCELLED) {
                sum.cancelledCount++;
                continue;
            }
            sum.showCount++;
            sum.ticketsSold += RoadieSettlement.nz(s.Tickets_Sold__c);
            if (s.Venue__r != null) {
                sum.capacity += RoadieSettlement.nz(s.Venue__r.Capacity__c);
            }
            Decimal gross = RoadieSettlement.gross(s.Ticket_Price__c, s.Tickets_Sold__c);
            sum.gross += gross;
            sum.artistPayout += RoadieSettlement.artistPayout(s.Guarantee__c, gross, s.Door_Split__c);
            Integer seen = showsPerDate.containsKey(s.Show_Date__c) ? showsPerDate.get(s.Show_Date__c) : 0;
            showsPerDate.put(s.Show_Date__c, seen + 1);
        }
        for (Tour_Expense__c e : expenses) {
            sum.expenses += RoadieSettlement.nz(e.Amount__c);
        }

        List<Date> dates = new List<Date>(showsPerDate.keySet());
        dates.sort();
        Integer run = 0;
        Integer best = 0;
        Date previous = null;
        Integer showDaysInTour = 0;
        for (Date d : dates) {
            if (showsPerDate.get(d) > 1) {
                sum.doubleBooked.add(d);
            }
            if (d >= tour.Start_Date__c && d <= tour.End_Date__c) {
                showDaysInTour++;
            }
            run = (previous != null && previous.addDays(1) == d) ? run + 1 : 1;
            best = Math.max(best, run);
            previous = d;
        }
        sum.longestRun = best;
        sum.daysOff = sum.tourDays - showDaysInTour;
        sum.sellThroughPercent = sum.capacity == 0 ? 0 : (100 * sum.ticketsSold / sum.capacity).setScale(1, RoundingMode.HALF_UP);
        sum.net = sum.artistPayout - sum.expenses;
        sum.budget = RoadieSettlement.nz(tour.Budget__c);
        sum.budgetLeft = sum.budget - sum.expenses;
        return sum;
    }
}
