/**
 * Nightly job: a confirmed tour whose dates include today becomes On Tour, and a tour whose end date
 * has passed becomes Finished. Schedule it with: System.schedule('Roadie tour status', '0 0 3 * * ?', new TourStatusUpdater());
 */
public with sharing class TourStatusUpdater implements Database.Batchable<SObject>, Schedulable {
    private final Date today;

    public TourStatusUpdater() {
        this(Date.today());
    }

    public TourStatusUpdater(Date today) {
        this.today = today;
    }

    public Database.QueryLocator start(Database.BatchableContext context) {
        return Database.getQueryLocator([
            SELECT Id, Status__c, Start_Date__c, End_Date__c
            FROM Tour__c
            WHERE Status__c IN ('Confirmed', 'On Tour')
        ]);
    }

    public void execute(Database.BatchableContext context, List<Tour__c> tours) {
        List<Tour__c> changed = new List<Tour__c>();
        for (Tour__c t : tours) {
            String next = nextStatus(t, today);
            if (next != t.Status__c) {
                changed.add(new Tour__c(Id = t.Id, Status__c = next));
            }
        }
        update changed;
    }

    public void finish(Database.BatchableContext context) {
    }

    public void execute(SchedulableContext context) {
        Database.executeBatch(new TourStatusUpdater(), 200);
    }

    public static String nextStatus(Tour__c t, Date today) {
        if (t.End_Date__c < today) {
            return 'Finished';
        }
        if (t.Status__c == 'Confirmed' && t.Start_Date__c <= today) {
            return 'On Tour';
        }
        return t.Status__c;
    }
}
