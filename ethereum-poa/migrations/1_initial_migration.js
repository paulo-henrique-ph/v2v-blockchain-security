const Migrations = artifacts.require("Migrations");

module.exports = function deployMigrations(deployer) {
  deployer.deploy(Migrations);
};
