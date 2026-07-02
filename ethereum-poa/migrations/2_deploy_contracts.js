const ITSRegistry = artifacts.require("ITSRegistry");

module.exports = function deployContracts(deployer) {
  deployer.deploy(ITSRegistry);
};
