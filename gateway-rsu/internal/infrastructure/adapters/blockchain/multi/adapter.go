package multi

import (
	"fmt"

	"github.com/phgp/v2x-gateway-rsu/internal/application/ports"
)

const targetBackendKey = "targetBackend"

// Adapter dispatches blockchain writes to provider-specific adapters.
type Adapter struct {
	defaultBackend string
	backends       map[string]ports.BlockchainPort
}

func NewAdapter(defaultBackend string, backends map[string]ports.BlockchainPort) *Adapter {
	copiedBackends := make(map[string]ports.BlockchainPort, len(backends))
	for name, backend := range backends {
		copiedBackends[name] = backend
	}

	return &Adapter{
		defaultBackend: defaultBackend,
		backends:       copiedBackends,
	}
}

func (a *Adapter) SubmitTransaction(tx map[string]interface{}) (string, error) {
	backendName := a.defaultBackend
	if candidate, ok := tx[targetBackendKey].(string); ok && candidate != "" {
		backendName = candidate
	}

	backend, err := a.resolveBackend(backendName)
	if err != nil {
		return "", err
	}

	return backend.SubmitTransaction(tx)
}

func (a *Adapter) SubmitBatch(txs []map[string]interface{}) (string, error) {
	backendName := a.defaultBackend
	if len(txs) > 0 {
		if candidate, ok := txs[0][targetBackendKey].(string); ok && candidate != "" {
			backendName = candidate
		}
	}

	backend, err := a.resolveBackend(backendName)
	if err != nil {
		return "", err
	}

	return backend.SubmitBatch(txs)
}

func (a *Adapter) resolveBackend(backendName string) (ports.BlockchainPort, error) {
	backend, ok := a.backends[backendName]
	if !ok {
		return nil, fmt.Errorf("unsupported blockchain backend: %s", backendName)
	}

	return backend, nil
}
