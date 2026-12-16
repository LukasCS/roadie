@IsTest
private class TourStatusUpdaterTest {
    @IsTest
    static void batchMovesToursAlong() {
        Date today = Date.newInstance(2027, 9, 15);
        Tour__c running = new Tour__c(Name = 'Now', Band__c = 'A', Status__c = 'Confirmed',
            Start_Date__c = today.addDays(-2), End_Date__c = today.addDays(3));
        Tour__c over = new Tour__c(Name = 'Over', Band__c = 'B', Status__c = 'On Tour',
            Start_Date__c = today.addDays(-20), End_Date__c = today.addDays(-1));
        Tour__c later = new Tour__c(Name = 'Later', Band__c = 'C', Status__c = 'Confirmed',
            Start_Date__c = today.addDays(10), End_Date__c = today.addDays(20));
        Tour__c planning = new Tour__c(Name = 'Idea', Band__c = 'D', Status__c = 'Planning',
            Start_Date__c = today.addDays(-5), End_Date__c = today.addDays(-4));
        insert new List<Tour__c>{ running, over, later, planning };

        Test.startTest();
        Database.executeBatch(new TourStatusUpdater(today));
        Test.stopTest();

        Map<Id, Tour__c> after = new Map<Id, Tour__c>([SELECT Status__c FROM Tour__c]);
        Assert.areEqual('On Tour', after.get(running.Id).Status__c);
        Assert.areEqual('Finished', after.get(over.Id).Status__c);
        Assert.areEqual('Confirmed', after.get(later.Id).Status__c);
        Assert.areEqual('Planning', after.get(planning.Id).Status__c, 'the batch only touches confirmed and running tours');
    }

    @IsTest
    static void scheduleStartsTheBatch() {
        Test.startTest();
        String jobId = System.schedule('Roadie test', '0 0 3 * * ?', new TourStatusUpdater());
        Test.stopTest();
        Assert.isNotNull(jobId);
    }
}
