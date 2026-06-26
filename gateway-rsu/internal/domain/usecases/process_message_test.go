package usecases

import (
	"testing"
	"time"

	"github.com/phgp/v2x-gateway-rsu/internal/domain/entities"
)

type securityPortMock struct{}

func (m *securityPortMock) ValidateSignature(message *entities.V2XMessage) (bool, error) {
	return true, nil
}

func (m *securityPortMock) CheckReplayAttack(messageID string, timestamp string) (bool, error) {
	return false, nil
}

func (m *securityPortMock) ValidatePlausibility(message *entities.V2XMessage) bool {
	return true
}

type blockchainPortMock struct {
	lastTransaction map[string]interface{}
}

func (m *blockchainPortMock) SubmitTransaction(transaction map[string]interface{}) (string, error) {
	m.lastTransaction = transaction
	return "tx-123", nil
}

func (m *blockchainPortMock) SubmitBatch(transactions []map[string]interface{}) (string, error) {
	return "batch-123", nil
}

func TestExecuteIncludesTargetBackendWhenProvided(t *testing.T) {
	// Arrange
	security := &securityPortMock{}
	blockchain := &blockchainPortMock{}
	useCase := NewProcessMessageUseCase(security, blockchain)

	message, err := entities.NewV2XMessage(entities.NewV2XMessageInput{
		MessageID:   "MSG-001",
		MessageType: "EMERGENCY_BRAKE",
		SenderID:    "VEHICLE-001",
		Timestamp:   time.Now(),
		Priority:    0,
		Latitude:    -23.5505,
		Longitude:   -46.6333,
		Signature:   "sig",
		Metadata: map[string]interface{}{
			"targetBackend": "iota",
		},
	})
	if err != nil {
		t.Fatalf("expected nil error creating message, got %v", err)
	}

	// Act
	result, err := useCase.Execute(message)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if result.Backend != "iota" {
		t.Fatalf("expected result backend=iota, got %s", result.Backend)
	}
	if blockchain.lastTransaction == nil {
		t.Fatal("expected transaction submission")
	}
	if got, ok := blockchain.lastTransaction["targetBackend"].(string); !ok || got != "iota" {
		t.Fatalf("expected targetBackend=iota, got %v", blockchain.lastTransaction["targetBackend"])
	}
}

func TestExecuteOmitsTargetBackendWhenNotProvided(t *testing.T) {
	// Arrange
	security := &securityPortMock{}
	blockchain := &blockchainPortMock{}
	useCase := NewProcessMessageUseCase(security, blockchain)

	message, err := entities.NewV2XMessage(entities.NewV2XMessageInput{
		MessageID:   "MSG-002",
		MessageType: "EMERGENCY_BRAKE",
		SenderID:    "VEHICLE-002",
		Timestamp:   time.Now(),
		Priority:    0,
		Latitude:    -23.5505,
		Longitude:   -46.6333,
		Signature:   "sig",
		Metadata:    map[string]interface{}{},
	})
	if err != nil {
		t.Fatalf("expected nil error creating message, got %v", err)
	}

	// Act
	result, err := useCase.Execute(message)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if result.Backend != "unspecified" {
		t.Fatalf("expected result backend=unspecified, got %s", result.Backend)
	}
	if blockchain.lastTransaction == nil {
		t.Fatal("expected transaction submission")
	}
	if _, exists := blockchain.lastTransaction["targetBackend"]; exists {
		t.Fatalf("expected targetBackend to be omitted, got %v", blockchain.lastTransaction["targetBackend"])
	}
}
