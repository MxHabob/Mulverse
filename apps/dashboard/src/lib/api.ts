import { client } from '@mulverse/sdk';

// Configure the SDK base URL and default options
client.setConfig({
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'https://api.mulverse.com',
});

export { client };
