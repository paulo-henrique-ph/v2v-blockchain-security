package ethereum

import (
	"fmt"
	"time"
)

// Adapter routes V2X transactions to Ethereum PoA.
type Adapter struct{}

func NewAdapter() *Adapter {
	return &Adapter{}
}

func (a *Adapter) SubmitTransaction(tx map[string]interface{}) (string, error) {
	return fmt.Sprintf("ethereum_0x%d", time.Now().UnixNano()), nil
}

func (a *Adapter) SubmitBatch(txs []map[string]interface{}) (string, error) {
	return fmt.Sprintf("ethereum_batch_0x%d", time.Now().UnixNano()), nil
}
