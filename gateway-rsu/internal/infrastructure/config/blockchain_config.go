package config

import (
	"fmt"
	"sort"
	"strings"
)

var supportedBlockchainBackends = map[string]struct{}{
	"fabric":   {},
	"ethereum": {},
	"iota":     {},
}

// ResolveBlockchainBackend validates BLOCKCHAIN_BACKEND and applies defaults.
func ResolveBlockchainBackend(configValue string) (string, error) {
	backend := strings.TrimSpace(configValue)
	if backend == "" {
		backend = "fabric"
	}

	if _, ok := supportedBlockchainBackends[backend]; !ok {
		allowed := make([]string, 0, len(supportedBlockchainBackends))
		for value := range supportedBlockchainBackends {
			allowed = append(allowed, value)
		}
		sort.Strings(allowed)

		return "", fmt.Errorf("BLOCKCHAIN_BACKEND=%q is unsupported (allowed: %s)", backend, strings.Join(allowed, ","))
	}

	return backend, nil
}
