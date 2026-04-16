// Test setup
require('dotenv').config({ path: '.env.test' });

// Extend timeout for slower systems
jest.setTimeout(10000);

// Clear all mocks after each test
afterEach(() => {
  jest.clearAllMocks();
});
