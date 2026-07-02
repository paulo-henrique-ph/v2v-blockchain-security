#include <algorithm>
#include <string>

#include <omnetpp.h>

using namespace omnetpp;

class RealisticV2XModel : public cSimpleModule {
  private:
    enum MessageKind {
        KIND_GENERATE = 100,
        KIND_CONFIRM = 101,
    };

    cMessage *generator = nullptr;

    std::string platform;
    std::string scenario;
    int numVehicles = 0;
    double messageRatePerVehicle = 0.0;

    simsignal_t e2eLatencySignal;
    simsignal_t consensusLatencySignal;
    simsignal_t networkLatencySignal;
    simsignal_t queueLatencySignal;
    simsignal_t generatedSignal;
    simsignal_t confirmedSignal;

    double scenarioFactor() const {
        if (scenario == "urban") return 1.15;
        if (scenario == "highway") return 0.90;
        return 1.00; // mixed/default
    }

    double networkBaseMs() const {
        if (scenario == "urban") return 18.0;
        if (scenario == "highway") return 11.0;
        return 14.0;
    }

    double platformConsensusMs() const {
        if (platform == "fabric") return 55.0;
        if (platform == "ethereum") return 95.0;
        if (platform == "iota") return 40.0;
        return 70.0;
    }

    simtime_t generationInterval() const {
        const double safeRate = std::max(0.01, messageRatePerVehicle);
        const double aggregateRate = std::max(1.0, numVehicles * safeRate);
        return SimTime(1.0 / aggregateRate);
    }

    double sampleLatencyMs() {
        const double loadPenalty = numVehicles * 0.02;
        const double queuePenalty = std::max(0, numVehicles - 100) * 0.03;

        const double networkMs = std::max(1.0, networkBaseMs() + normal(0.0, 1.5));
        const double queueMs = std::max(0.5, 6.0 + queuePenalty + normal(0.0, 1.0));
        const double consensusMs = std::max(
            1.0,
            platformConsensusMs() * scenarioFactor() + loadPenalty + normal(0.0, 2.0)
        );

        const double totalMs = std::max(1.0, networkMs + queueMs + consensusMs + normal(0.0, 3.0));

        emit(networkLatencySignal, networkMs);
        emit(queueLatencySignal, queueMs);
        emit(consensusLatencySignal, consensusMs);

        return totalMs;
    }

  protected:
    void initialize() override {
        platform = par("platform").stdstringValue();
        scenario = par("scenario").stdstringValue();
        numVehicles = par("numVehicles").intValue();
        messageRatePerVehicle = par("messageRatePerVehicle").doubleValue();

        e2eLatencySignal = registerSignal("e2eLatency");
        consensusLatencySignal = registerSignal("consensusLatency");
        networkLatencySignal = registerSignal("networkLatency");
        queueLatencySignal = registerSignal("queueLatency");
        generatedSignal = registerSignal("messagesGenerated");
        confirmedSignal = registerSignal("messagesConfirmed");

        generator = new cMessage("Generate", KIND_GENERATE);
        scheduleAt(simTime(), generator);
    }

    void handleMessage(cMessage *msg) override {
        if (msg->getKind() == KIND_GENERATE) {
            emit(generatedSignal, 1.0);

            const double totalLatencyMs = sampleLatencyMs();
            cMessage *confirm = new cMessage("Confirm", KIND_CONFIRM);
            confirm->addPar("latencyMs") = totalLatencyMs;
            scheduleAt(simTime() + SimTime(totalLatencyMs / 1000.0), confirm);

            const simtime_t next = simTime() + generationInterval();
            scheduleAt(next, msg);
            return;
        }

        if (msg->getKind() == KIND_CONFIRM) {
            emit(confirmedSignal, 1.0);
            emit(e2eLatencySignal, msg->par("latencyMs").doubleValue());
            delete msg;
            return;
        }

        delete msg;
    }

    void finish() override {
        if (generator) {
            cancelAndDelete(generator);
            generator = nullptr;
        }
    }
};

Define_Module(RealisticV2XModel);



