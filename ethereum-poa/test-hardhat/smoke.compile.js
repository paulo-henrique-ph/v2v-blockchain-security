const assert = require('node:assert');

describe('Hardhat smoke', function () {
  it('builds ITSRegistry artifact', async function () {
    // Arrange/Act
    const artifact = await hre.artifacts.readArtifact('ITSRegistry');

    // Assert
    assert.ok(Array.isArray(artifact.abi));
    assert.ok(typeof artifact.bytecode === 'string');
    assert.ok(artifact.bytecode.startsWith('0x'));
  });
});

