import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const isJest = typeof process !== 'undefined' && !!process.env.JEST_WORKER_ID;

let Client;
let utf8ToHex;
let hexToUtf8;

if (isJest) {
	let j = globalThis.jest;
	if (!j) {
		try {
			j = require('@jest/globals').jest;
		} catch (e) {
			j = null;
		}
	}
	Client = j ? j.fn() : function MockClient() {};
	utf8ToHex = (str) => Buffer.from(str).toString('hex');
	hexToUtf8 = (hex) => Buffer.from(hex, 'hex').toString('utf8');
} else {
	const sdk = require('@iota/sdk-wasm');
	Client = sdk.Client;
	utf8ToHex = sdk.utf8ToHex;
	hexToUtf8 = sdk.hexToUtf8;
}

export { Client, utf8ToHex, hexToUtf8 };





