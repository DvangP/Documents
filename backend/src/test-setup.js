// Test setup
// Load the isolated test environment so Jest never uses the live app configuration.
require('dotenv').config({ path: '.env.test' });

// Extend timeout for slower systems
jest.setTimeout(10000);

// Clear all mocks after each test
afterEach(() => {
  // Keep test cases independent even if later suites start mocking shared modules.
  jest.clearAllMocks();
});
