import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const isJest = typeof process !== 'undefined' && !!process.env.JEST_WORKER_ID;

const jestGlobal = globalThis.jest || (() => {
	try {
		return require('@jest/globals').jest;
	} catch {
		return null;
	}
})();

const sdkBindings = isJest
	? {
		Client: jestGlobal ? jestGlobal.fn() : function MockClient() {},
		utf8ToHex: (str) => Buffer.from(str).toString('hex'),
		hexToUtf8: (hex) => Buffer.from(hex, 'hex').toString('utf8'),
	}
	: require('@iota/sdk-wasm');

const { Client, utf8ToHex, hexToUtf8 } = sdkBindings;

export { Client, utf8ToHex, hexToUtf8 };





