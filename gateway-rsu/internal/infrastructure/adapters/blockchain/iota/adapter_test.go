package iota

import (
	"strings"
	"testing"
)

func TestAdapterSubmitTransactionGeneratesIOTAID(t *testing.T) {
	// Arrange
	adapter := NewAdapter()
	tx := map[string]interface{}{"messageId": "MSG-001"}

	// Act
	txID, err := adapter.SubmitTransaction(tx)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if !strings.HasPrefix(txID, "iota_0x") {
		t.Fatalf("expected iota tx id prefix, got %s", txID)
	}
}
