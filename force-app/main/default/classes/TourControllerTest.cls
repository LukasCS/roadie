@IsTest
private class TourControllerTest {
    @IsTest
    static void listsToursAndVenues() {
        RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        RoadieTestData.venue('Teatro Faro', 900);
        Assert.areEqual(1, TourController.getTours().size());
        Assert.areEqual('Teatro Faro', TourController.getVenues()[0].Name);
    }

    @IsTest
    static void createsShowAndReturnsDetail() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        Venue__c v = RoadieTestData.venue('Teatro Faro', 900);
        Id showId = TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 2), 2000, 25, 85);
        Assert.isNotNull(showId);
        TourService.TourDetail d = TourController.getTourDetail(t.Id);
        Assert.areEqual(1, d.shows.size());
        Assert.areEqual('Hold', d.shows[0].status);
        RoadieTestData.same(2000, d.shows[0].artistPayout, 'payout');
    }

    @IsTest
    static void doubleBookingComesBackAsAMessage() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        Venue__c v = RoadieTestData.venue('Teatro Faro', 900);
        TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 3), 0, 10, 80);
        try {
            TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 3), 0, 10, 80);
            Assert.fail('a second show on the same date must fail');
        } catch (AuraHandledException e) {
            Assert.areEqual(ShowTriggerHandler.DOUBLE_BOOKED, e.getMessage());
        }
    }

    @IsTest
    static void missingFieldsAreRejected() {
        try {
            TourController.createShow(null, null, null, null, null, null);
            Assert.fail('missing venue and date must fail');
        } catch (AuraHandledException e) {
            Assert.areEqual('Choose a venue and a date.', e.getMessage());
        }
    }

    @IsTest
    static void updatesStatusAndRejectsUnknownStatus() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        Venue__c v = RoadieTestData.venue('Teatro Faro', 900);
        Id showId = TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 4), 0, 10, 80);
        TourController.updateShowStatus(showId, 'Confirmed');
        Assert.areEqual('Confirmed', [SELECT Status__c FROM Show__c WHERE Id = :showId].Status__c);
        try {
            TourController.updateShowStatus(showId, 'Postponed');
            Assert.fail('unknown status must fail');
        } catch (AuraHandledException e) {
            Assert.areEqual('Unknown show status: Postponed', e.getMessage());
        }
    }

    @IsTest
    static void statusChangeThatClashesComesBackAsAMessage() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        Venue__c v = RoadieTestData.venue('Teatro Faro', 900);
        Id first = TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 5), 0, 10, 80);
        TourController.updateShowStatus(first, 'Cancelled');
        TourController.createShow(t.Id, v.Id, Date.newInstance(2027, 8, 5), 0, 10, 80);
        try {
            TourController.updateShowStatus(first, 'Confirmed');
            Assert.fail('reviving a cancelled show onto a taken date must fail');
        } catch (AuraHandledException e) {
            Assert.areEqual(ShowTriggerHandler.DOUBLE_BOOKED, e.getMessage());
        }
    }

    @IsTest
    static void unknownTourComesBackAsAMessage() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 8, 1), Date.newInstance(2027, 8, 5));
        Id tourId = t.Id;
        delete t;
        try {
            TourController.getTourDetail(tourId);
            Assert.fail('a deleted tour must fail');
        } catch (AuraHandledException e) {
            Assert.areEqual('That tour was not found.', e.getMessage());
        }
    }
}
