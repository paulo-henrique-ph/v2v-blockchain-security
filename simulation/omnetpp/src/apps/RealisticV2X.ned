package apps;

simple RealisticV2XModel {
    parameters:
        string platform = default("fabric");
        string scenario = default("urban");
        int numVehicles = default(50);
        double messageRatePerVehicle = default(0.08); // messages/second/vehicle
        @signal[e2eLatency](type=double);
        @signal[consensusLatency](type=double);
        @signal[networkLatency](type=double);
        @signal[queueLatency](type=double);
        @signal[messagesGenerated](type=double);
        @signal[messagesConfirmed](type=double);
        @statistic[e2eLatency](source=e2eLatency; record=mean,histogram);
        @statistic[consensusLatency](source=consensusLatency; record=mean,histogram);
        @statistic[networkLatency](source=networkLatency; record=mean,histogram);
        @statistic[queueLatency](source=queueLatency; record=mean,histogram);
        @statistic[messagesGenerated](source=messagesGenerated; record=count);
        @statistic[messagesConfirmed](source=messagesConfirmed; record=count);
        @class(RealisticV2XModel);
}

network RealisticV2XNetwork {
    parameters:
        @display("bgb=320,140");
    submodules:
        model: RealisticV2XModel {
            @display("p=160,70");
        }
}


