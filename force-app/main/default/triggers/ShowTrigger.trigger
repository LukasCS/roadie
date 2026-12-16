trigger ShowTrigger on Show__c (before insert, before update) {
    ShowTriggerHandler.beforeSave(Trigger.new);
}
