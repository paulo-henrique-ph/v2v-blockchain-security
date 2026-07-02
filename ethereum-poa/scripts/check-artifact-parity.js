const fs = require('node:fs');
const path = require('node:path');

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function normalizeAbi(abi) {
  return abi
    .map((item) => ({
      type: item.type,
      name: item.name || '',
      stateMutability: item.stateMutability || '',
      inputs: (item.inputs || []).map((input) => input.type),
      outputs: (item.outputs || []).map((output) => output.type),
      anonymous: !!item.anonymous,
    }))
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

const truffleArtifactPath = path.join(__dirname, '..', 'build', 'contracts', 'ITSRegistry.json');
const hardhatArtifactPath = path.join(
  __dirname,
  '..',
  'artifacts-hardhat',
  'contracts',
  'ITSRegistry.sol',
  'ITSRegistry.json'
);

if (!fs.existsSync(truffleArtifactPath) || !fs.existsSync(hardhatArtifactPath)) {
  console.error('Missing ITSRegistry artifact for parity check. Run parity:compile first.');
  process.exit(1);
}

const truffleArtifact = readJson(truffleArtifactPath);
const hardhatArtifact = readJson(hardhatArtifactPath);

const truffleAbi = normalizeAbi(truffleArtifact.abi || []);
const hardhatAbi = normalizeAbi(hardhatArtifact.abi || []);

if (JSON.stringify(truffleAbi) !== JSON.stringify(hardhatAbi)) {
  console.error('ABI mismatch between Truffle and Hardhat artifacts for ITSRegistry.');
  process.exit(1);
}

console.log('ABI parity check passed for ITSRegistry.');

