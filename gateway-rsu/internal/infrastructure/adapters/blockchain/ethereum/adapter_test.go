package ethereum

import (
	"strings"
	"testing"
)

func TestAdapterSubmitTransactionGeneratesEthereumID(t *testing.T) {
	// Arrange
	adapter := NewAdapter()
	tx := map[string]interface{}{"messageId": "MSG-001"}

	// Act
	txID, err := adapter.SubmitTransaction(tx)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if !strings.HasPrefix(txID, "ethereum_0x") {
		t.Fatalf("expected ethereum tx id prefix, got %s", txID)
	}
}
