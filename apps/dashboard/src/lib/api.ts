import { client } from '@mulverse/sdk';

// Configure the SDK base URL and default options
client.setConfig({
  baseUrl: window.location.origin,
});

export { client };
