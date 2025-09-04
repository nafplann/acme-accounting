module.exports = {
  displayName: 'Integration Tests',
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testMatch: ['**/tickets.controller.spec.ts'], // Only integration tests
  transform: {
    '.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  setupFilesAfterEnv: ['./tests/setupJest.ts'],
  maxWorkers: 1, // Force serial execution
  runInBand: true, // Ensure serial execution
};
