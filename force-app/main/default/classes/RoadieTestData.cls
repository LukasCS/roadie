@IsTest
public class RoadieTestData {
    public static Map<String, Object> cases() {
        StaticResource resource = [SELECT Body FROM StaticResource WHERE Name = 'RoadieCases' LIMIT 1];
        return (Map<String, Object>) JSON.deserializeUntyped(resource.Body.toString());
    }

    public static Decimal dec(Object value) {
        return value == null ? null : Decimal.valueOf(String.valueOf(value));
    }

    /** Compares two amounts by value, so 2000 and 2000.00 are equal. */
    public static void same(Decimal expected, Decimal actual, String label) {
        Assert.isTrue(expected == actual, label + ': expected ' + expected + ', got ' + actual);
    }

    public static Tour__c tour(Date startDate, Date endDate) {
        Tour__c t = new Tour__c(
            Name = 'Test Tour',
            Band__c = 'The Test Band',
            Status__c = 'Confirmed',
            Start_Date__c = startDate,
            End_Date__c = endDate,
            Budget__c = 10000
        );
        insert t;
        return t;
    }

    public static Venue__c venue(String name, Integer capacity) {
        Venue__c v = new Venue__c(Name = name, City__c = 'Valparaiso', Country__c = 'Chile', Capacity__c = capacity);
        insert v;
        return v;
    }

    public static Show__c show(Id tourId, Id venueId, Date showDate) {
        return new Show__c(
            Tour__c = tourId,
            Venue__c = venueId,
            Show_Date__c = showDate,
            Status__c = 'Confirmed',
            Guarantee__c = 1000,
            Ticket_Price__c = 20,
            Tickets_Sold__c = 100,
            Door_Split__c = 85
        );
    }
}
