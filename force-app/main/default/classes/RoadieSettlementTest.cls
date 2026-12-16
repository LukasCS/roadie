@IsTest
private class RoadieSettlementTest {
    @IsTest
    static void sharedCasesMatch() {
        List<Object> settlement = (List<Object>) RoadieTestData.cases().get('settlement');
        Assert.isTrue(settlement.size() >= 5, 'the static resource holds the settlement cases');
        for (Object o : settlement) {
            Map<String, Object> c = (Map<String, Object>) o;
            String label = (String) c.get('label');
            Decimal gross = RoadieSettlement.gross(RoadieTestData.dec(c.get('ticketPrice')), RoadieTestData.dec(c.get('ticketsSold')));
            RoadieTestData.same(RoadieTestData.dec(c.get('gross')), gross, label + ': gross');
            Decimal payout = RoadieSettlement.artistPayout(
                RoadieTestData.dec(c.get('guarantee')), gross, RoadieTestData.dec(c.get('doorSplit'))
            );
            RoadieTestData.same(RoadieTestData.dec(c.get('artistPayout')), payout, label + ': payout');
        }
    }

    @IsTest
    static void payoutFromShowRecord() {
        Show__c s = new Show__c(Guarantee__c = 100, Ticket_Price__c = 10, Tickets_Sold__c = 50, Door_Split__c = 80);
        RoadieTestData.same(400, RoadieSettlement.artistPayout(s), 'payout');
    }
}
