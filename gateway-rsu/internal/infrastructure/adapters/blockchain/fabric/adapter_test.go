package fabric

import (
	"strings"
	"testing"
)

func TestAdapterSubmitTransactionGeneratesFabricID(t *testing.T) {
	// Arrange
	adapter := NewAdapter()
	tx := map[string]interface{}{"messageId": "MSG-001"}

	// Act
	txID, err := adapter.SubmitTransaction(tx)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if !strings.HasPrefix(txID, "fabric_0x") {
		t.Fatalf("expected fabric tx id prefix, got %s", txID)
	}
}
