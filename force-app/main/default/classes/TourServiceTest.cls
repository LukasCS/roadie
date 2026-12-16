@IsTest
private class TourServiceTest {
    @IsTest
    static void summaryMatchesSharedCase() {
        Map<String, Object> c = (Map<String, Object>) RoadieTestData.cases().get('tour');
        Tour__c tour = new Tour__c(
            Name = (String) c.get('name'),
            Band__c = (String) c.get('band'),
            Status__c = (String) c.get('status'),
            Start_Date__c = Date.valueOf((String) c.get('startDate')),
            End_Date__c = Date.valueOf((String) c.get('endDate')),
            Budget__c = RoadieTestData.dec(c.get('budget'))
        );
        List<Show__c> shows = new List<Show__c>();
        for (Object o : (List<Object>) c.get('shows')) {
            Map<String, Object> s = (Map<String, Object>) o;
            Show__c show = new Show__c(
                Show_Date__c = Date.valueOf((String) s.get('showDate')),
                Status__c = (String) s.get('status'),
                Ticket_Price__c = RoadieTestData.dec(s.get('ticketPrice')),
                Tickets_Sold__c = RoadieTestData.dec(s.get('ticketsSold')),
                Guarantee__c = RoadieTestData.dec(s.get('guarantee')),
                Door_Split__c = RoadieTestData.dec(s.get('doorSplit'))
            );
            show.Venue__r = new Venue__c(Capacity__c = RoadieTestData.dec(s.get('capacity')));
            shows.add(show);
        }
        List<Tour_Expense__c> expenses = new List<Tour_Expense__c>();
        for (Object amount : (List<Object>) c.get('expenses')) {
            expenses.add(new Tour_Expense__c(Amount__c = RoadieTestData.dec(amount)));
        }

        TourService.TourSummary sum = TourService.summarize(tour, shows, expenses);
        Map<String, Object> e = (Map<String, Object>) c.get('expected');
        RoadieTestData.same(RoadieTestData.dec(e.get('tourDays')), sum.tourDays, 'tourDays');
        RoadieTestData.same(RoadieTestData.dec(e.get('showCount')), sum.showCount, 'showCount');
        RoadieTestData.same(RoadieTestData.dec(e.get('cancelledCount')), sum.cancelledCount, 'cancelledCount');
        RoadieTestData.same(RoadieTestData.dec(e.get('daysOff')), sum.daysOff, 'daysOff');
        RoadieTestData.same(RoadieTestData.dec(e.get('longestRun')), sum.longestRun, 'longestRun');
        RoadieTestData.same(RoadieTestData.dec(e.get('ticketsSold')), sum.ticketsSold, 'ticketsSold');
        RoadieTestData.same(RoadieTestData.dec(e.get('capacity')), sum.capacity, 'capacity');
        RoadieTestData.same(RoadieTestData.dec(e.get('sellThroughPercent')), sum.sellThroughPercent, 'sellThroughPercent');
        RoadieTestData.same(RoadieTestData.dec(e.get('gross')), sum.gross, 'gross');
        RoadieTestData.same(RoadieTestData.dec(e.get('artistPayout')), sum.artistPayout, 'artistPayout');
        RoadieTestData.same(RoadieTestData.dec(e.get('expenses')), sum.expenses, 'expenses');
        RoadieTestData.same(RoadieTestData.dec(e.get('net')), sum.net, 'net');
        RoadieTestData.same(RoadieTestData.dec(e.get('budgetLeft')), sum.budgetLeft, 'budgetLeft');
        List<Object> doubleBooked = (List<Object>) e.get('doubleBooked');
        Assert.areEqual(doubleBooked.size(), sum.doubleBooked.size(), 'doubleBooked count');
        Assert.areEqual(Date.valueOf((String) doubleBooked[0]), sum.doubleBooked[0], 'doubleBooked date');
    }

    @IsTest
    static void detailReadsRecordsFromTheOrg() {
        Tour__c t = RoadieTestData.tour(Date.newInstance(2027, 5, 1), Date.newInstance(2027, 5, 3));
        Venue__c v = RoadieTestData.venue('Sala Prueba', 300);
        insert new List<Show__c>{
            RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 5, 1)),
            RoadieTestData.show(t.Id, v.Id, Date.newInstance(2027, 5, 3))
        };
        insert new Tour_Expense__c(Tour__c = t.Id, Category__c = 'Travel', Amount__c = 250);

        Test.startTest();
        TourService.TourDetail d = TourService.getDetail(t.Id);
        Test.stopTest();

        Assert.areEqual(2, d.shows.size());
        Assert.areEqual('Sala Prueba', d.shows[0].venue);
        RoadieTestData.same(2000, d.shows[0].gross, 'gross');
        RoadieTestData.same(1700, d.shows[0].artistPayout, 'payout');
        Assert.areEqual(2, d.summary.showCount);
        Assert.areEqual(1, d.summary.daysOff);
        Assert.areEqual(1, d.summary.longestRun);
        RoadieTestData.same(3400 - 250, d.summary.net, 'net');
        RoadieTestData.same(33.3, d.summary.sellThroughPercent, 'sell-through');
    }

    @IsTest
    static void emptyTourHasZeroes() {
        Tour__c t = new Tour__c(Name = 'Empty', Start_Date__c = Date.newInstance(2027, 1, 1), End_Date__c = Date.newInstance(2027, 1, 1));
        TourService.TourSummary sum = TourService.summarize(t, new List<Show__c>(), new List<Tour_Expense__c>());
        Assert.areEqual(0, sum.showCount);
        RoadieTestData.same(0, sum.sellThroughPercent, 'sell-through');
        Assert.areEqual(1, sum.daysOff);
        Assert.areEqual(0, sum.longestRun);
        RoadieTestData.same(0, sum.budgetLeft, 'budget left');
    }
}
