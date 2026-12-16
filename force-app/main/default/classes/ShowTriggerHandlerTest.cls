@IsTest
private class ShowTriggerHandlerTest {
    static Tour__c t;
    static Venue__c v;

    static void setup() {
        t = RoadieTestData.tour(Date.newInstance(2027, 6, 1), Date.newInstance(2027, 6, 10));
        v = RoadieTestData.venue('Galpon Sur', 400);
    }

    @IsTest
    static void storesArtistPayout() {
        setup();
        Show__c s = RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 2));
        insert s;
        RoadieTestData.same(1700, [SELECT Artist_Payout__c FROM Show__c WHERE Id = :s.Id].Artist_Payout__c, 'payout');
    }

    @IsTest
    static void rejectsDateOutsideTour() {
        setup();
        Database.SaveResult r = Database.insert(RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 7, 1)), false);
        Assert.isFalse(r.isSuccess());
        Assert.areEqual(ShowTriggerHandler.OUTSIDE_TOUR, r.getErrors()[0].getMessage());
    }

    @IsTest
    static void rejectsSecondShowOnSameDate() {
        setup();
        insert RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 3));
        Database.SaveResult r = Database.insert(RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 3)), false);
        Assert.isFalse(r.isSuccess());
        Assert.areEqual(ShowTriggerHandler.DOUBLE_BOOKED, r.getErrors()[0].getMessage());
    }

    @IsTest
    static void rejectsDuplicateInsideOneInsert() {
        setup();
        List<Database.SaveResult> rs = Database.insert(new List<Show__c>{
            RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 4)),
            RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 4))
        }, false);
        Assert.isTrue(rs[0].isSuccess());
        Assert.isFalse(rs[1].isSuccess());
    }

    @IsTest
    static void cancelledShowFreesTheDate() {
        setup();
        Show__c first = RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 5));
        insert first;
        first.Status__c = 'Cancelled';
        update first;
        insert RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 5));
        Assert.areEqual(2, [SELECT COUNT() FROM Show__c WHERE Tour__c = :t.Id]);
    }

    @IsTest
    static void updatingAShowDoesNotClashWithItself() {
        setup();
        Show__c s = RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 6));
        insert s;
        s.Tickets_Sold__c = 300;
        update s;
        RoadieTestData.same(5100, [SELECT Artist_Payout__c FROM Show__c WHERE Id = :s.Id].Artist_Payout__c, 'payout');
    }

    @IsTest
    static void rejectsSalesAboveCapacity() {
        setup();
        Show__c s = RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 6, 7));
        s.Tickets_Sold__c = 401;
        Database.SaveResult r = Database.insert(s, false);
        Assert.isFalse(r.isSuccess());
        Assert.areEqual(ShowTriggerHandler.OVER_CAPACITY, r.getErrors()[0].getMessage());
    }
}
