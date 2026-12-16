/**
 * Runs before shows are saved. It keeps each show inside its tour's dates, stops a tour from playing two
 * shows on one date, stops ticket sales above the venue's capacity, and stores the artist payout.
 */
public with sharing class ShowTriggerHandler {
    public static final String OUTSIDE_TOUR = 'The show date is outside the tour dates.';
    public static final String DOUBLE_BOOKED = 'This tour already has a show on that date.';
    public static final String OVER_CAPACITY = 'Tickets sold is more than the venue capacity.';

    public static void beforeSave(List<Show__c> shows) {
        Set<Id> tourIds = new Set<Id>();
        Set<Id> venueIds = new Set<Id>();
        Set<Id> ownIds = new Set<Id>();
        for (Show__c s : shows) {
            tourIds.add(s.Tour__c);
            if (s.Venue__c != null) {
                venueIds.add(s.Venue__c);
            }
            if (s.Id != null) {
                ownIds.add(s.Id);
            }
        }
        Map<Id, Tour__c> tours = new Map<Id, Tour__c>(
            [SELECT Id, Start_Date__c, End_Date__c FROM Tour__c WHERE Id IN :tourIds]
        );
        Map<Id, Venue__c> venues = new Map<Id, Venue__c>(
            [SELECT Id, Capacity__c FROM Venue__c WHERE Id IN :venueIds]
        );

        Set<String> taken = new Set<String>();
        for (Show__c other : [
            SELECT Tour__c, Show_Date__c FROM Show__c
            WHERE Tour__c IN :tourIds AND Status__c != :TourService.CANCELLED AND Id NOT IN :ownIds
        ]) {
            taken.add(key(other));
        }

        for (Show__c s : shows) {
            if (s.Show_Date__c == null) {
                continue; // the required-field check rejects it after the trigger
            }
            Tour__c tour = tours.get(s.Tour__c);
            if (tour != null && (s.Show_Date__c < tour.Start_Date__c || s.Show_Date__c > tour.End_Date__c)) {
                s.Show_Date__c.addError(OUTSIDE_TOUR);
                continue;
            }
            if (s.Status__c != TourService.CANCELLED) {
                if (taken.contains(key(s))) {
                    s.Show_Date__c.addError(DOUBLE_BOOKED);
                    continue;
                }
                taken.add(key(s));
            }
            Venue__c venue = venues.get(s.Venue__c);
            if (venue != null && venue.Capacity__c != null && RoadieSettlement.nz(s.Tickets_Sold__c) > venue.Capacity__c) {
                s.Tickets_Sold__c.addError(OVER_CAPACITY);
                continue;
            }
            s.Artist_Payout__c = RoadieSettlement.artistPayout(s);
        }
    }

    private static String key(Show__c s) {
        return String.valueOf(s.Tour__c) + '|' + String.valueOf(s.Show_Date__c);
    }
}
