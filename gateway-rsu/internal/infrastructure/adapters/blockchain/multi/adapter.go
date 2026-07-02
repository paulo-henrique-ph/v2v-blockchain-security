package multi

import (
	"fmt"

	"github.com/phgp/v2x-gateway-rsu/internal/application/ports"
)

const targetBackendKey = "targetBackend"
const errMixedBatchBackends = "mixed targetBackend values are not allowed in a single batch"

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

	// Persist resolved backend for downstream observability.
	tx[targetBackendKey] = backendName

	return backend.SubmitTransaction(tx)
}

func (a *Adapter) SubmitBatch(txs []map[string]interface{}) (string, error) {
	backendName, err := a.resolveBatchBackend(txs)
	if err != nil {
		return "", err
	}

	backend, err := a.resolveBackend(backendName)
	if err != nil {
		return "", err
	}

	for _, tx := range txs {
		tx[targetBackendKey] = backendName
	}

	return backend.SubmitBatch(txs)
}

func (a *Adapter) resolveBatchBackend(txs []map[string]interface{}) (string, error) {
	resolvedBatchBackend := a.defaultBackend
	if len(txs) == 0 {
		return resolvedBatchBackend, nil
	}

	hasExplicitBackend := false
	for _, tx := range txs {
		candidate := resolveTransactionBackend(tx, a.defaultBackend)
		if !hasExplicitBackend {
			resolvedBatchBackend = candidate
			hasExplicitBackend = true
			continue
		}

		if candidate != resolvedBatchBackend {
			return "", fmt.Errorf(errMixedBatchBackends)
		}
	}

	return resolvedBatchBackend, nil
}

func resolveTransactionBackend(tx map[string]interface{}, defaultBackend string) string {
	if candidate, ok := tx[targetBackendKey].(string); ok && candidate != "" {
		return candidate
	}

	return defaultBackend
}

func (a *Adapter) resolveBackend(backendName string) (ports.BlockchainPort, error) {
	backend, ok := a.backends[backendName]
	if !ok {
		return nil, fmt.Errorf("unsupported blockchain backend: %s", backendName)
	}

	return backend, nil
}
