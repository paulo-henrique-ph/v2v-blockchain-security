require('@nomicfoundation/hardhat-ethers');

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    localhost: {
      url: 'http://127.0.0.1:8545',
      chainId: 1337,
    },
    poa: {
      url: 'http://127.0.0.1:8545',
      chainId: 1337,
    },
  },
  paths: {
    sources: "./contracts",
    tests: "./test-hardhat",
    cache: "./cache-hardhat",
    artifacts: "./artifacts-hardhat",
  },
};



