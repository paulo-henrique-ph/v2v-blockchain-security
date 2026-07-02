#include "blockchain-integration-base.h"
#include <omnetpp.h>
#include <string>
#include <chrono>
#include <cstdlib>

using namespace omnetpp;

class FabricIntegrationModule : public BlockchainIntegrationBase {
private:
    std::string bridgeHost = "127.0.0.1";
    int bridgePort = 4101;
    std::string bridgePath = "/submit";
    int bridgeTimeoutMs = 1200;

    static std::string escapeJson(const std::string& input) {
        std::string output;
        output.reserve(input.size());
        for (char ch : input) {
            if (ch == '"' || ch == '\\') {
                output.push_back('\\');
            }
            output.push_back(ch);
        }
        return output;
    }

    bool postToBridge(const std::string& payload) const {
        const std::string body =
            std::string("{\"messageId\":\"") + std::to_string(getSimulation()->getEventNumber()) +
            "\",\"senderId\":\"sim-rsu\",\"messageType\":\"SIMULATED\",\"priority\":2,\"payload\":{\"raw\":\"" +
            escapeJson(payload) + "\"}}";

        const std::string url = "http://" + bridgeHost + ":" + std::to_string(bridgePort) + bridgePath;
        const std::string command =
            "curl -sS -o /dev/null -m " + std::to_string(bridgeTimeoutMs / 1000.0) +
            " -H 'Content-Type: application/json' -X POST '" + url + "' --data '" + body + "'";

        const int exitCode = std::system(command.c_str());
        return exitCode == 0;
    }

protected:
    virtual void initialize() override {
        if (hasPar("bridgeHost")) {
            bridgeHost = par("bridgeHost").stdstringValue();
        }
        if (hasPar("bridgePort")) {
            bridgePort = par("bridgePort").intValue();
        }
        if (hasPar("bridgePath")) {
            bridgePath = par("bridgePath").stdstringValue();
        }
        if (hasPar("bridgeTimeoutMs")) {
            bridgeTimeoutMs = par("bridgeTimeoutMs").intValue();
        }

        EV << "FabricIntegrationModule initialized: "
           << bridgeHost << ":" << bridgePort << bridgePath << endl;
    }
    virtual void handleMessage(cMessage *msg) override {
        // Handle incoming messages (e.g., transaction requests)
        std::string payload = msg->getName();
        submitTransaction(payload);
        delete msg;
    }
    virtual void submitTransaction(const std::string& payload) override {
        auto start = std::chrono::steady_clock::now();
        const bool bridgeOk = postToBridge(payload);
        if (!bridgeOk) {
            EV_WARN << "Fabric bridge submission failed for payload=" << payload << endl;
        }

        // Simulate confirmation delay
        simtime_t confirmationDelay = SimTime(0.1);
        scheduleAt(simTime() + confirmationDelay, new cMessage("FabricTxConfirmed"));
        auto end = std::chrono::steady_clock::now();
        double latency = std::chrono::duration<double, std::milli>(end - start).count();
        recordMetric("e2eLatency", latency);
    }
    virtual void recordMetric(const std::string& metric, double value) override {
        // Record metric (e.g., using OMNeT++ signals)
        emit(registerSignal(metric.c_str()), value);
    }
};

Define_Module(FabricIntegrationModule);
