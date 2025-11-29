import { pathsToModuleNameMapper } from 'ts-jest';

// Load tsconfig paths
const tsconfig = require('./tsconfig.base.json');
const compilerOptions = tsconfig.compilerOptions || {};

// Convert TypeScript paths to Jest module name mapper using ts-jest utility
const moduleNameMapper = pathsToModuleNameMapper(compilerOptions.paths || {}, {
  prefix: '<rootDir>/',
});

export default {
  preset: './jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.spec.json',
      },
    ],
  },
  transformIgnorePatterns: ['node_modules/(?!(@library-service|@prisma)/)'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  coverageDirectory: './coverage',
  moduleNameMapper,
  setupFilesAfterEnv: ['<rootDir>/tests/test-setup.ts'],
  testMatch: [
    '<rootDir>/tests/**/*.spec.ts',
    '<rootDir>/tests/**/*.test.ts',
    '<rootDir>/libs/**/*.spec.ts',
    '<rootDir>/libs/**/*.test.ts',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/dist/', '/.generated/', '/coverage/'],
  collectCoverageFrom: [
    'apps/**/*.{ts,js}',
    'libs/**/*.{ts,js}',
    '!**/*.spec.ts',
    '!**/*.test.ts',
    '!**/main.ts',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/dist/**',
    '!**/.generated/**',
  ],
  maxWorkers: '50%',
  testTimeout: 30000,
  verbose: true,
  projects: undefined, // Disable Nx project mode to run all tests together
};
