const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();

  const ITSRegistry = await ethers.getContractFactory('ITSRegistry', deployer);
  const registry = await ITSRegistry.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();

  const deployment = {
    contract: 'ITSRegistry',
    address,
    deployer: deployer.address,
    network: {
      name: hre.network.name,
      chainId: Number(network.chainId),
    },
    deployedAt: new Date().toISOString(),
  };

  const outputPath = path.join(__dirname, '..', 'config', 'deployment.json');
  fs.writeFileSync(outputPath, `${JSON.stringify(deployment, null, 2)}\n`, 'utf8');

  console.log(`ITSRegistry deployed to: ${address}`);
  console.log(`Deployment metadata written to: ${outputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

