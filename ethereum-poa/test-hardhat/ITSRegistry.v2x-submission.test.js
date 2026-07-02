const { expect } = require('chai');

async function expectRevert(txPromise, messageFragment) {
  try {
    await txPromise;
    expect.fail('Expected transaction to revert');
  } catch (error) {
    expect(String(error.message)).to.include(messageFragment);
  }
}

describe('ITSRegistry (Hardhat) - V2X Message Submission', function () {
  let registry;
  let owner;
  let vehicle1;
  let vehicle2;

  beforeEach(async function () {
    [owner, vehicle1, vehicle2] = await ethers.getSigners();

    // Arrange
    const ITSRegistry = await ethers.getContractFactory('ITSRegistry', owner);
    registry = await ITSRegistry.deploy();
    await registry.waitForDeployment();

    // Mirror Truffle setup for V2X tests: register one valid vehicle.
    await registry.connect(vehicle1).registerVehicle('VEHICLE-001', 'public-key-1');
  });

  it('submits a valid V2X message successfully (Scenario A - Critical)', async function () {
    // Arrange
    const messageId = 'MSG-001';
    const messageHash = 'hash123';
    const messageType = 'EMERGENCY_BRAKE';
    const priority = 0;
    const latitude = -23550500;
    const longitude = -46633300;
    const signature = 'signature';

    // Act
    const tx = await registry
      .connect(vehicle1)
      .submitV2XMessage(messageId, messageHash, messageType, priority, latitude, longitude, signature);
    const receipt = await tx.wait();

    // Assert
    const submittedEvent = receipt.logs
      .map((log) => {
        try {
          return registry.interface.parseLog(log);
        } catch (error) {
          if (!String(error?.message).includes('no matching event')) {
            throw error;
          }
          return null;
        }
      })
      .find((event) => event?.name === 'V2XMessageSubmitted');

    expect(submittedEvent).to.not.equal(undefined);
    expect(submittedEvent.args.messageId).to.equal(messageId);
    expect(submittedEvent.args.messageType).to.equal(messageType);
    expect(submittedEvent.args.senderId).to.equal('VEHICLE-001');
    expect(submittedEvent.args.priority).to.equal(0n);

    const message = await registry.getV2XMessage(messageId);
    expect(message.messageId).to.equal(messageId);
    expect(message.messageType).to.equal(messageType);
    expect(message.priority).to.equal(0n);
    expect(message.latitude).to.equal(BigInt(latitude));
    expect(message.longitude).to.equal(BigInt(longitude));
    expect(message.status).to.equal('validated');
  });

  it('submits V2I message (Scenario B)', async function () {
    // Arrange
    const messageId = 'MSG-V2I-001';

    // Act
    await registry
      .connect(vehicle1)
      .submitV2XMessage(messageId, 'hash-v2i', 'TRAFFIC_LIGHT', 1, 0, 0, 'sig');

    // Assert
    const message = await registry.getV2XMessage(messageId);
    expect(message.messageType).to.equal('TRAFFIC_LIGHT');
    expect(message.priority).to.equal(1n);
  });

  it('submits road condition message (Scenario C)', async function () {
    // Arrange
    const messageId = 'MSG-ADVERSE-001';

    // Act
    await registry
      .connect(vehicle1)
      .submitV2XMessage(messageId, 'hash-adverse', 'WET_ROAD', 2, 0, 0, 'sig');

    // Assert
    const message = await registry.getV2XMessage(messageId);
    expect(message.messageType).to.equal('WET_ROAD');
    expect(message.priority).to.equal(2n);
  });

  it('rejects duplicate message ID (replay attack prevention)', async function () {
    // Arrange
    const messageId = 'MSG-001';
    await registry
      .connect(vehicle1)
      .submitV2XMessage(messageId, 'hash', 'EMERGENCY_BRAKE', 0, 0, 0, 'sig');

    // Act + Assert
    await expectRevert(
      registry.connect(vehicle1).submitV2XMessage(messageId, 'hash2', 'ACCIDENT_ALERT', 0, 0, 0, 'sig2'),
      'replay attack detected'
    );
  });

  it('rejects message from unregistered vehicle', async function () {
    // Arrange
    const messageId = 'MSG-002';

    // Act + Assert
    await expectRevert(
      registry.connect(vehicle2).submitV2XMessage(messageId, 'hash', 'TEST', 0, 0, 0, 'sig'),
      'Vehicle not registered'
    );
  });

  it('rejects invalid priority level', async function () {
    // Arrange
    const messageId = 'MSG-003';

    // Act + Assert
    await expectRevert(
      registry.connect(vehicle1).submitV2XMessage(messageId, 'hash', 'TEST', 5, 0, 0, 'sig'),
      'Invalid priority level'
    );
  });

  it('checks if message exists', async function () {
    // Arrange
    const messageId = 'MSG-001';
    await registry
      .connect(vehicle1)
      .submitV2XMessage(messageId, 'hash', 'EMERGENCY_BRAKE', 0, 0, 0, 'sig');

    // Act
    const exists = await registry.messageExists(messageId);
    const notExists = await registry.messageExists('MSG-999');

    // Assert
    expect(exists).to.equal(true);
    expect(notExists).to.equal(false);
  });

  it('returns the correct message count', async function () {
    // Arrange
    await registry
      .connect(vehicle1)
      .submitV2XMessage('MSG-001', 'h1', 'EMERGENCY_BRAKE', 0, 0, 0, 's1');
    await registry
      .connect(vehicle1)
      .submitV2XMessage('MSG-002', 'h2', 'ACCIDENT_ALERT', 0, 0, 0, 's2');
    await registry
      .connect(vehicle1)
      .submitV2XMessage('MSG-003', 'h3', 'WET_ROAD', 2, 0, 0, 's3');

    // Act
    const count = await registry.getMessageCount();

    // Assert
    expect(count).to.equal(3n);
  });

  it('gets all message IDs', async function () {
    // Arrange
    await registry
      .connect(vehicle1)
      .submitV2XMessage('MSG-001', 'h1', 'EMERGENCY_BRAKE', 0, 0, 0, 's1');
    await registry
      .connect(vehicle1)
      .submitV2XMessage('MSG-002', 'h2', 'TRAFFIC_LIGHT', 1, 0, 0, 's2');

    // Act
    const messageIds = await registry.getAllMessageIds();

    // Assert
    expect(messageIds).to.deep.equal(['MSG-001', 'MSG-002']);
  });
});

