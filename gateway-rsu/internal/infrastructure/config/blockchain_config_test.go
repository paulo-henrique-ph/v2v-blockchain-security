package config

import "testing"

func TestResolveBlockchainBackendDefaultsToFabric(t *testing.T) {
	// Arrange
	input := ""

	// Act
	backend, err := ResolveBlockchainBackend(input)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if backend != "fabric" {
		t.Fatalf("expected fabric backend, got %s", backend)
	}
}

func TestResolveBlockchainBackendAcceptsSupportedValue(t *testing.T) {
	// Arrange
	input := "ethereum"

	// Act
	backend, err := ResolveBlockchainBackend(input)

	// Assert
	if err != nil {
		t.Fatalf("expected nil error, got %v", err)
	}
	if backend != "ethereum" {
		t.Fatalf("expected ethereum backend, got %s", backend)
	}
}

func TestResolveBlockchainBackendRejectsUnsupportedValue(t *testing.T) {
	// Arrange
	input := "bitcoin"

	// Act
	_, err := ResolveBlockchainBackend(input)

	// Assert
	if err == nil {
		t.Fatal("expected error for unsupported backend")
	}
}
