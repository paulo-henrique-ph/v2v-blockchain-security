// Package usecases contains domain use cases
// Hexagonal Architecture - Domain Layer (Business Logic)
package usecases

import (
	"time"

	"github.com/phgp/v2x-gateway-rsu/internal/application/ports"
	"github.com/phgp/v2x-gateway-rsu/internal/domain/entities"
)

// ProcessMessageUseCase handles message processing business logic
type ProcessMessageUseCase struct {
	securityPort   ports.SecurityPort
	blockchainPort ports.BlockchainPort
}

// NewProcessMessageUseCase creates a new use case
func NewProcessMessageUseCase(
	securityPort ports.SecurityPort,
	blockchainPort ports.BlockchainPort,
) *ProcessMessageUseCase {
	return &ProcessMessageUseCase{
		securityPort:   securityPort,
		blockchainPort: blockchainPort,
	}
}

// Execute runs the message processing workflow
func (uc *ProcessMessageUseCase) Execute(message *entities.V2XMessage) (*ports.ProcessingResult, error) {
	startTime := time.Now()

	result := newProcessingResult(message)

	// Business Rule: Validate signature
	isValid, err := uc.securityPort.ValidateSignature(message)
	if err != nil {
		return failWithError(result, "Signature validation error", startTime), err
	}
	if !isValid {
		return rejectWithReason(result, "Invalid digital signature", startTime), nil
	}

	// Business Rule: Check replay attack
	isReplay, err := uc.securityPort.CheckReplayAttack(
		message.MessageID,
		message.Timestamp.Format(time.RFC3339),
	)
	if err != nil {
		return failWithError(result, "Replay check error", startTime), err
	}
	if isReplay {
		return rejectWithReason(result, "Replay attack detected", startTime), nil
	}

	// Business Rule: Validate plausibility
	if !uc.securityPort.ValidatePlausibility(message) {
		return rejectWithReason(result, "Implausible data detected", startTime), nil
	}

	// Business Rule: Critical messages submit immediately
	if message.IsCritical() {
		return uc.submitCriticalMessage(message, result, startTime)
	}

	// Business Rule: Non-critical messages should be aggregated
	result.Success = true
	result.Status = "aggregated"
	result.Latency = time.Since(startTime).Milliseconds()
	return result, nil
}

func newProcessingResult(message *entities.V2XMessage) *ports.ProcessingResult {
	result := &ports.ProcessingResult{
		MessageID: message.MessageID,
		Timestamp: time.Now().Format(time.RFC3339),
		Backend:   "unspecified",
	}

	if message.Metadata != nil {
		if targetBackend, ok := message.Metadata["targetBackend"].(string); ok && targetBackend != "" {
			result.Backend = targetBackend
		}
	}

	return result
}

func failWithError(result *ports.ProcessingResult, errorMessage string, startTime time.Time) *ports.ProcessingResult {
	result.Success = false
	result.Error = errorMessage
	result.Latency = time.Since(startTime).Milliseconds()
	return result
}

func rejectWithReason(result *ports.ProcessingResult, reason string, startTime time.Time) *ports.ProcessingResult {
	result.Success = false
	result.Reason = reason
	result.Latency = time.Since(startTime).Milliseconds()
	return result
}

func (uc *ProcessMessageUseCase) submitCriticalMessage(
	message *entities.V2XMessage,
	result *ports.ProcessingResult,
	startTime time.Time,
) (*ports.ProcessingResult, error) {
	transaction := message.ToTransaction()
	if targetBackend, ok := resolveTargetBackendFromMetadata(message.Metadata); ok {
		transaction["targetBackend"] = targetBackend
	}

	txHash, err := uc.blockchainPort.SubmitTransaction(transaction)
	if routedBackend, ok := transaction["targetBackend"].(string); ok && routedBackend != "" {
		result.Backend = routedBackend
	}
	if err != nil {
		return failWithError(result, "Blockchain submission error", startTime), err
	}

	result.Success = true
	result.TxHash = txHash
	result.Status = "submitted"
	result.Latency = time.Since(startTime).Milliseconds()
	return result, nil
}

func resolveTargetBackendFromMetadata(metadata map[string]interface{}) (string, bool) {
	if metadata == nil {
		return "", false
	}

	targetBackend, ok := metadata["targetBackend"].(string)
	if !ok || targetBackend == "" {
		return "", false
	}

	return targetBackend, true
}
