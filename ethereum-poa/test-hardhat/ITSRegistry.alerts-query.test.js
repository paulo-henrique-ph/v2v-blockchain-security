const { expect } = require('chai');

async function expectRevert(txPromise, messageFragment) {
  try {
    await txPromise;
    expect.fail('Expected transaction to revert');
  } catch (error) {
    expect(String(error.message)).to.include(messageFragment);
  }
}

describe('ITSRegistry (Hardhat) - Security Alerts and Query Operations', function () {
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
  });

  describe('Security Alerts', function () {
    beforeEach(async function () {
      // Arrange
      await registry.connect(vehicle1).registerVehicle('VEHICLE-001', 'public-key-1');
    });

    it('submits a security alert successfully', async function () {
      // Arrange
      const alertId = 'ALERT-001';
      const alertType = 'MALICIOUS_BEHAVIOR';
      const severity = 'HIGH';
      const description = 'Suspicious activity detected';

      // Act
      const tx = await registry
        .connect(vehicle1)
        .submitSecurityAlert(alertId, alertType, severity, description);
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
        .find((event) => event?.name === 'SecurityAlertSubmitted');

      expect(submittedEvent).to.not.equal(undefined);
      expect(submittedEvent.args.alertId).to.equal(alertId);
      expect(submittedEvent.args.vehicleId).to.equal('VEHICLE-001');
      expect(submittedEvent.args.alertType).to.equal(alertType);

      const alert = await registry.getSecurityAlert(alertId);
      expect(alert.alertId).to.equal(alertId);
      expect(alert.vehicleId).to.equal('VEHICLE-001');
      expect(alert.alertType).to.equal(alertType);
      expect(alert.severity).to.equal(severity);
      expect(alert.description).to.equal(description);
    });

    it('rejects alert from unregistered vehicle', async function () {
      // Arrange
      const alertId = 'ALERT-002';

      // Act + Assert
      await expectRevert(
        registry.connect(vehicle2).submitSecurityAlert(alertId, 'TEST', 'LOW', 'Test'),
        'Vehicle not registered'
      );
    });

    it('rejects duplicate alert ID', async function () {
      // Arrange
      const alertId = 'ALERT-001';
      await registry.connect(vehicle1).submitSecurityAlert(alertId, 'TEST1', 'LOW', 'Test');

      // Act + Assert
      await expectRevert(
        registry.connect(vehicle1).submitSecurityAlert(alertId, 'TEST2', 'HIGH', 'Test'),
        'Alert ID already exists'
      );
    });

    it('returns the correct alert count', async function () {
      // Arrange
      await registry.connect(vehicle1).submitSecurityAlert('ALERT-001', 'TYPE1', 'HIGH', 'Desc1');
      await registry.connect(vehicle1).submitSecurityAlert('ALERT-002', 'TYPE2', 'MEDIUM', 'Desc2');

      // Act
      const count = await registry.getAlertCount();

      // Assert
      expect(count).to.equal(2n);
    });

    it('gets all alert IDs', async function () {
      // Arrange
      await registry.connect(vehicle1).submitSecurityAlert('ALERT-001', 'TYPE1', 'HIGH', 'Desc1');
      await registry.connect(vehicle1).submitSecurityAlert('ALERT-002', 'TYPE2', 'LOW', 'Desc2');

      // Act
      const alertIds = await registry.getAllAlertIds();

      // Assert
      expect(alertIds).to.deep.equal(['ALERT-001', 'ALERT-002']);
    });
  });

  describe('Query Operations', function () {
    beforeEach(async function () {
      // Arrange
      await registry.connect(vehicle1).registerVehicle('VEHICLE-001', 'key1');
      await registry.connect(vehicle2).registerVehicle('VEHICLE-002', 'key2');
    });

    it('returns error when querying non-existent vehicle', async function () {
      // Act + Assert
      await expectRevert(registry.getVehicle('VEHICLE-999'), 'Vehicle not found');
    });

    it('returns error when querying non-existent message', async function () {
      // Act + Assert
      await expectRevert(registry.getV2XMessage('MSG-999'), 'Message not found');
    });

    it('returns error when querying non-existent alert', async function () {
      // Act + Assert
      await expectRevert(registry.getSecurityAlert('ALERT-999'), 'Alert not found');
    });
  });
});

