const { expect } = require('chai');

describe('ITSRegistry (Hardhat) - Vehicle Registration', function () {
  let registry;
  let owner;
  let vehicle1;
  let vehicle2;
  let vehicle3;

  async function expectRevert(txPromise, messageFragment) {
    try {
      await txPromise;
      expect.fail('Expected transaction to revert');
    } catch (error) {
      expect(String(error.message)).to.include(messageFragment);
    }
  }

  beforeEach(async function () {
    [owner, vehicle1, vehicle2, vehicle3] = await ethers.getSigners();

    // Arrange
    const ITSRegistry = await ethers.getContractFactory('ITSRegistry', owner);
    registry = await ITSRegistry.deploy();
    await registry.waitForDeployment();
  });

  it('registers a new vehicle successfully', async function () {
    // Arrange
    const vehicleId = 'VEHICLE-001';
    const publicKey = '0x1234567890abcdef';

    // Act
    const tx = await registry.connect(vehicle1).registerVehicle(vehicleId, publicKey);
    await tx.wait();

    // Assert
    const isRegistered = await registry.isVehicleRegistered(vehicleId);
    expect(isRegistered).to.equal(true);

    const vehicle = await registry.getVehicle(vehicleId);
    expect(vehicle.vehicleId).to.equal(vehicleId);
    expect(vehicle.publicKey).to.equal(publicKey);
    expect(vehicle.vehicleAddress).to.equal(vehicle1.address);
    expect(vehicle.isRegistered).to.equal(true);
  });

  it('rejects duplicate vehicle ID registration', async function () {
    // Arrange
    const vehicleId = 'VEHICLE-001';
    const publicKey = '0x1234567890abcdef';
    await registry.connect(vehicle1).registerVehicle(vehicleId, publicKey);

    // Act + Assert
    await expectRevert(
      registry.connect(vehicle2).registerVehicle(vehicleId, publicKey),
      'Vehicle already registered'
    );
  });

  it('rejects duplicate address registration', async function () {
    // Arrange
    const vehicleId1 = 'VEHICLE-001';
    const vehicleId2 = 'VEHICLE-002';
    const publicKey = '0x1234567890abcdef';
    await registry.connect(vehicle1).registerVehicle(vehicleId1, publicKey);

    // Act + Assert
    await expectRevert(
      registry.connect(vehicle1).registerVehicle(vehicleId2, publicKey),
      'Address already registered to another vehicle'
    );
  });

  it('returns the correct vehicle count', async function () {
    // Arrange
    await registry.connect(vehicle1).registerVehicle('VEHICLE-001', 'key1');
    await registry.connect(vehicle2).registerVehicle('VEHICLE-002', 'key2');
    await registry.connect(vehicle3).registerVehicle('VEHICLE-003', 'key3');

    // Act
    const count = await registry.getVehicleCount();

    // Assert
    expect(count).to.equal(3n);
  });

  it('returns all registered vehicle IDs', async function () {
    // Arrange
    await registry.connect(vehicle1).registerVehicle('VEHICLE-001', 'key1');
    await registry.connect(vehicle2).registerVehicle('VEHICLE-002', 'key2');

    // Act
    const vehicleIds = await registry.getAllVehicleIds();

    // Assert
    expect(vehicleIds).to.deep.equal(['VEHICLE-001', 'VEHICLE-002']);
  });
});

