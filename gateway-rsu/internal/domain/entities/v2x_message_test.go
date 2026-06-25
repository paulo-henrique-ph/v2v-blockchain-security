package entities_test

import (
	"testing"
	"time"

	"github.com/phgp/v2x-gateway-rsu/internal/domain/entities"
)

func TestNewV2XMessage(t *testing.T) {
	t.Run("should create valid message", func(t *testing.T) {
		msg, err := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-001",
			MessageType: "EMERGENCY_BRAKE",
			SenderID:    "VEHICLE-001",
			Timestamp:   time.Now(),
			Priority:    0,
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "test-signature",
			Metadata:    nil,
		})

		if err != nil {
			t.Errorf("Expected no error, got %v", err)
		}
		if msg == nil {
			t.Error("Expected message, got nil")
		}
		if msg.MessageID != "MSG-001" {
			t.Errorf("Expected MSG-001, got %s", msg.MessageID)
		}
	})

	t.Run("should reject invalid priority", func(t *testing.T) {
		_, err := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-002",
			MessageType: "TRAFFIC_UPDATE",
			SenderID:    "VEHICLE-002",
			Timestamp:   time.Now(),
			Priority:    5, // Invalid
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if err == nil {
			t.Error("Expected error for invalid priority")
		}
	})

	t.Run("should reject invalid coordinates", func(t *testing.T) {
		_, err := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-003",
			MessageType: "TRAFFIC_UPDATE",
			SenderID:    "VEHICLE-003",
			Timestamp:   time.Now(),
			Priority:    1,
			Latitude:    999, // Invalid
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if err == nil {
			t.Error("Expected error for invalid coordinates")
		}
	})
}

func TestV2XMessage_IsCritical(t *testing.T) {
	t.Run("should identify critical message", func(t *testing.T) {
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-CRITICAL",
			MessageType: "EMERGENCY_BRAKE",
			SenderID:    "VEHICLE-001",
			Timestamp:   time.Now(),
			Priority:    0, // Critical
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if !msg.IsCritical() {
			t.Error("Expected message to be critical")
		}
	})

	t.Run("should not identify non-critical as critical", func(t *testing.T) {
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-NORMAL",
			MessageType: "TRAFFIC_UPDATE",
			SenderID:    "VEHICLE-002",
			Timestamp:   time.Now(),
			Priority:    2, // Non-critical
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if msg.IsCritical() {
			t.Error("Expected message to not be critical")
		}
	})
}

func TestV2XMessage_ShouldAggregate(t *testing.T) {
	msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
		MessageID:   "MSG-AGG",
		MessageType: "TRAFFIC_UPDATE",
		SenderID:    "VEHICLE-003",
		Timestamp:   time.Now(),
		Priority:    2,
		Latitude:    -23.5505,
		Longitude:   -46.6333,
		Signature:   "sig",
		Metadata:    nil,
	})

	if !msg.ShouldAggregate(0) {
		t.Error("Expected message to be aggregated")
	}

	if msg.ShouldAggregate(2) {
		t.Error("Expected message to not be aggregated")
	}
}

func TestV2XMessage_IsEmergency(t *testing.T) {
	t.Run("should identify emergency type", func(t *testing.T) {
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-EMERGENCY",
			MessageType: "EMERGENCY_BRAKE",
			SenderID:    "VEHICLE-004",
			Timestamp:   time.Now(),
			Priority:    0,
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if !msg.IsEmergency() {
			t.Error("Expected emergency type")
		}
	})

	t.Run("should not identify normal as emergency", func(t *testing.T) {
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-NORMAL",
			MessageType: "TRAFFIC_UPDATE",
			SenderID:    "VEHICLE-005",
			Timestamp:   time.Now(),
			Priority:    2,
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if msg.IsEmergency() {
			t.Error("Expected non-emergency type")
		}
	})
}

func TestV2XMessage_GetUrgencyLevel(t *testing.T) {
	tests := []struct {
		priority int
		expected string
	}{
		{0, "CRITICAL"},
		{1, "HIGH"},
		{2, "NORMAL"},
		{3, "LOW"},
	}

	for _, tt := range tests {
		t.Run(tt.expected, func(t *testing.T) {
			msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
				MessageID:   "MSG-TEST",
				MessageType: "TEST",
				SenderID:    "VEHICLE-TEST",
				Timestamp:   time.Now(),
				Priority:    tt.priority,
				Latitude:    -23.5505,
				Longitude:   -46.6333,
				Signature:   "sig",
				Metadata:    nil,
			})

			if msg.GetUrgencyLevel() != tt.expected {
				t.Errorf("Expected %s, got %s", tt.expected, msg.GetUrgencyLevel())
			}
		})
	}
}

func TestV2XMessage_IsFresh(t *testing.T) {
	t.Run("should identify fresh message", func(t *testing.T) {
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-FRESH",
			MessageType: "TEST",
			SenderID:    "VEHICLE-001",
			Timestamp:   time.Now(),
			Priority:    0,
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if !msg.IsFresh(10 * time.Second) {
			t.Error("Expected fresh message")
		}
	})

	t.Run("should identify stale message", func(t *testing.T) {
		oldTime := time.Now().Add(-20 * time.Second)
		msg, _ := entities.NewV2XMessage(entities.NewV2XMessageInput{
			MessageID:   "MSG-STALE",
			MessageType: "TEST",
			SenderID:    "VEHICLE-002",
			Timestamp:   oldTime,
			Priority:    0,
			Latitude:    -23.5505,
			Longitude:   -46.6333,
			Signature:   "sig",
			Metadata:    nil,
		})

		if msg.IsFresh(10 * time.Second) {
			t.Error("Expected stale message")
		}
	})
}
