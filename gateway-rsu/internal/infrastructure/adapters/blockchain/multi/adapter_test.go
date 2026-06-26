package multi

import (
	"strings"
	"testing"

	"github.com/phgp/v2x-gateway-rsu/internal/application/ports"
)

type fakeBackend struct {
	lastTx    map[string]interface{}
	lastBatch []map[string]interface{}
	result    string
}

func (f *fakeBackend) SubmitTransaction(tx map[string]interface{}) (string, error) {
	f.lastTx = tx
	return f.result, nil
}

func (f *fakeBackend) SubmitBatch(txs []map[string]interface{}) (string, error) {
	f.lastBatch = txs
	return f.result, nil
}

func TestAdapterSubmitTransactionRoutesToRequestedBackend(t *testing.T) {
	// Arrange
	iotaBackend := &fakeBackend{result: "iota_tx"}
	adapter := NewAdapter("fabric", map[string]ports.BlockchainPort{
		"fabric": &fakeBackend{result: "fabric_tx"},
		"iota":   iotaBackend,
	})
	tx := map[string]interface{}{"targetBackend": "iota"}

	// Act
	txID, err := adapter.SubmitTransaction(tx)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if txID != "iota_tx" {
		t.Fatalf("expected iota_tx, got %s", txID)
	}
	if iotaBackend.lastTx == nil {
		t.Fatal("expected iota backend to receive transaction")
	}
}

func TestAdapterSubmitTransactionUsesDefaultBackend(t *testing.T) {
	// Arrange
	fabricBackend := &fakeBackend{result: "fabric_tx"}
	adapter := NewAdapter("fabric", map[string]ports.BlockchainPort{
		"fabric": fabricBackend,
	})
	tx := map[string]interface{}{"messageId": "MSG-001"}

	// Act
	txID, err := adapter.SubmitTransaction(tx)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if txID != "fabric_tx" {
		t.Fatalf("expected fabric_tx, got %s", txID)
	}
	if fabricBackend.lastTx == nil {
		t.Fatal("expected fabric backend to receive transaction")
	}
	if got, ok := tx["targetBackend"].(string); !ok || got != "fabric" {
		t.Fatalf("expected targetBackend=fabric annotation, got %v", tx["targetBackend"])
	}
}

func TestAdapterSubmitTransactionReturnsErrorForUnsupportedBackend(t *testing.T) {
	// Arrange
	adapter := NewAdapter("fabric", map[string]ports.BlockchainPort{
		"fabric": &fakeBackend{result: "fabric_tx"},
	})
	tx := map[string]interface{}{"targetBackend": "unknown"}

	// Act
	_, err := adapter.SubmitTransaction(tx)

	// Assert
	if err == nil {
		t.Fatal("expected error, got nil")
	}
	if !strings.Contains(err.Error(), "unsupported blockchain backend") {
		t.Fatalf("expected unsupported backend error, got %v", err)
	}
}

func TestAdapterSubmitBatchRoutesByFirstTransactionBackend(t *testing.T) {
	// Arrange
	ethBackend := &fakeBackend{result: "eth_batch"}
	adapter := NewAdapter("fabric", map[string]ports.BlockchainPort{
		"fabric":   &fakeBackend{result: "fabric_batch"},
		"ethereum": ethBackend,
	})
	txs := []map[string]interface{}{{"targetBackend": "ethereum"}}

	// Act
	batchID, err := adapter.SubmitBatch(txs)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if batchID != "eth_batch" {
		t.Fatalf("expected eth_batch, got %s", batchID)
	}
	if len(ethBackend.lastBatch) != 1 {
		t.Fatalf("expected 1 transaction in ethereum backend batch, got %d", len(ethBackend.lastBatch))
	}
}

func TestAdapterSubmitBatchRejectsMixedBackends(t *testing.T) {
	// Arrange
	fabricBackend := &fakeBackend{result: "fabric_batch"}
	ethBackend := &fakeBackend{result: "eth_batch"}
	adapter := NewAdapter("fabric", map[string]ports.BlockchainPort{
		"fabric":   fabricBackend,
		"ethereum": ethBackend,
	})
	txs := []map[string]interface{}{
		{"targetBackend": "fabric"},
		{"targetBackend": "ethereum"},
	}

	// Act
	_, err := adapter.SubmitBatch(txs)

	// Assert
	if err == nil {
		t.Fatal("expected mixed backend batch error, got nil")
	}
	if !strings.Contains(err.Error(), "mixed targetBackend values") {
		t.Fatalf("expected mixed backend batch error, got %v", err)
	}
	if fabricBackend.lastBatch != nil {
		t.Fatal("expected no dispatch to fabric backend")
	}
	if ethBackend.lastBatch != nil {
		t.Fatal("expected no dispatch to ethereum backend")
	}
}
