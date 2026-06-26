package services

import "testing"

func TestDTOToEntityUsesTopLevelTargetBackend(t *testing.T) {
	// Arrange
	service := &MessageProcessingService{}
	dto := map[string]interface{}{
		"messageId":     "MSG-001",
		"messageType":   "EMERGENCY_BRAKE",
		"senderId":      "VEHICLE-001",
		"timestamp":     "2026-06-26T12:00:00Z",
		"priority":      float64(0),
		"latitude":      -23.55,
		"longitude":     -46.63,
		"signature":     "sig",
		"targetBackend": "ethereum",
		"metadata": map[string]interface{}{
			"targetBackend": "fabric",
		},
	}

	// Act
	entity, err := service.dtoToEntity(dto)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if got, _ := entity.Metadata["targetBackend"].(string); got != "ethereum" {
		t.Fatalf("expected targetBackend ethereum, got %v", entity.Metadata["targetBackend"])
	}
}

func TestDTOToEntityFallsBackToLegacyMetadataTargetBackend(t *testing.T) {
	// Arrange
	service := &MessageProcessingService{}
	dto := map[string]interface{}{
		"messageId":   "MSG-002",
		"messageType": "EMERGENCY_BRAKE",
		"senderId":    "VEHICLE-002",
		"timestamp":   "2026-06-26T12:00:00Z",
		"priority":    float64(0),
		"latitude":    -23.55,
		"longitude":   -46.63,
		"signature":   "sig",
		"metadata": map[string]interface{}{
			"targetBackend": "iota",
		},
	}

	// Act
	entity, err := service.dtoToEntity(dto)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if got, _ := entity.Metadata["targetBackend"].(string); got != "iota" {
		t.Fatalf("expected targetBackend iota, got %v", entity.Metadata["targetBackend"])
	}
}

func TestDTOToEntitySupportsStringMetadataMapFromGRPC(t *testing.T) {
	// Arrange
	service := &MessageProcessingService{}
	dto := map[string]interface{}{
		"messageId":   "MSG-003",
		"messageType": "EMERGENCY_BRAKE",
		"senderId":    "VEHICLE-003",
		"timestamp":   "2026-06-26T12:00:00Z",
		"priority":    float64(0),
		"latitude":    -23.55,
		"longitude":   -46.63,
		"signature":   "sig",
		"metadata": map[string]string{
			"targetBackend": "fabric",
		},
	}

	// Act
	entity, err := service.dtoToEntity(dto)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if got, _ := entity.Metadata["targetBackend"].(string); got != "fabric" {
		t.Fatalf("expected targetBackend fabric, got %v", entity.Metadata["targetBackend"])
	}
}
