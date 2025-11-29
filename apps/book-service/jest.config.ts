export default {
  displayName: 'book-service',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', {
      tsconfig: {
        experimentalDecorators: true,
        emitDecoratorMetadata: true,
        allowJs: true,
      }
    }],
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@library-service|@prisma)/)'
  ],
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/apps/book-service',
  moduleNameMapper: {
    '^@library-service/(.*)$': '<rootDir>/../../libs/$1/src',
  },
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  collectCoverageFrom: [
    'src/**/*.{ts,js}',
    '!src/**/*.spec.ts',
    '!src/**/*.test.ts',
    '!src/main.ts',
  ],
};

