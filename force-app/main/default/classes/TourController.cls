/**
 * What the Lightning web components call. Errors reach the page as AuraHandledException messages.
 */
public with sharing class TourController {
    public static final Set<String> SHOW_STATUSES = new Set<String>{ 'Hold', 'Confirmed', 'Played', 'Cancelled' };

    @AuraEnabled(cacheable=true)
    public static List<Tour__c> getTours() {
        return [
            SELECT Id, Name, Band__c, Status__c, Start_Date__c, End_Date__c, Budget__c
            FROM Tour__c
            WITH USER_MODE
            ORDER BY Start_Date__c DESC, Name
            LIMIT 200
        ];
    }

    @AuraEnabled(cacheable=true)
    public static List<Venue__c> getVenues() {
        return [
            SELECT Id, Name, City__c, Country__c, Capacity__c
            FROM Venue__c
            WITH USER_MODE
            ORDER BY Country__c, City__c, Name
            LIMIT 500
        ];
    }

    @AuraEnabled
    public static TourService.TourDetail getTourDetail(Id tourId) {
        try {
            return TourService.getDetail(tourId);
        } catch (QueryException e) {
            throw error('That tour was not found.');
        }
    }

    @AuraEnabled
    public static Id createShow(Id tourId, Id venueId, Date showDate, Decimal guarantee, Decimal ticketPrice, Decimal doorSplit) {
        if (tourId == null || venueId == null || showDate == null) {
            throw error('Choose a venue and a date.');
        }
        Show__c show = new Show__c(
            Tour__c = tourId,
            Venue__c = venueId,
            Show_Date__c = showDate,
            Status__c = 'Hold',
            Guarantee__c = guarantee,
            Ticket_Price__c = ticketPrice,
            Door_Split__c = doorSplit,
            Tickets_Sold__c = 0
        );
        try {
            insert as user show;
        } catch (DmlException e) {
            throw error(e.getDmlMessage(0));
        }
        return show.Id;
    }

    @AuraEnabled
    public static void updateShowStatus(Id showId, String status) {
        if (!SHOW_STATUSES.contains(status)) {
            throw error('Unknown show status: ' + status);
        }
        try {
            update as user new Show__c(Id = showId, Status__c = status);
        } catch (DmlException e) {
            throw error(e.getDmlMessage(0));
        }
    }

    private static AuraHandledException error(String message) {
        AuraHandledException e = new AuraHandledException(message);
        e.setMessage(message);
        return e;
    }
}
