# @mulverse/sdk

Unified TypeScript/JavaScript SDK for Mulverse Platform licensing, hardware seat activations, offline Ed25519 verification, and software release distribution.

## Installation

```bash
npm install @mulverse/sdk
# or
bun add @mulverse/sdk
```

## Quick Start

### 1. Configure the Client
```typescript
import { client } from '@mulverse/sdk';

// Point client to your Mulverse Platform instance
client.setConfig({
  baseUrl: 'https://your-platform.fly.dev', // or http://localhost:8080 locally
});
```

### 2. Activate License & Bind Hardware Seat
```typescript
import { publicActivate } from '@mulverse/sdk';

async function activateApp() {
  const response = await publicActivate({
    body: {
      license_key: 'KEY_XXXX_YYYY_ZZZZ', // or raw product key
      installation_id: 'HW-NODE-FINGERPRINT-12345',
      machine_label: "Engineer's MacBook Pro",
      platform: 'macos', // 'windows' | 'macos' | 'linux'
      app_version: '1.0.0',
    },
  });

  if (response.data) {
    const { signed_token, license, key_id } = response.data;
    console.log('Activation token received:', signed_token);
    // Store signed_token locally for offline verification
  }
}
```

### 3. Periodic Heartbeat / Seat Refresh
```typescript
import { publicRefresh } from '@mulverse/sdk';

async function sendHeartbeat(installationId: string, licenseId: string) {
  const resp = await publicRefresh({
    body: {
      installation_id: installationId,
      license_id: licenseId,
    },
  });
  console.log('License refreshed:', resp.data);
}
```

### 4. Release Device Seat (Deactivate)
```typescript
import { publicDeactivate } from '@mulverse/sdk';

async function releaseSeat(installationId: string, licenseId: string) {
  await publicDeactivate({
    body: {
      installation_id: installationId,
      license_id: licenseId,
    },
  });
  console.log('Seat deactivated successfully.');
}
```

### 5. Check for Updates
```typescript
import { publicCheckUpdates } from '@mulverse/sdk';

async function checkForUpdates(productId: string, currentVersion: string) {
  const resp = await publicCheckUpdates({
    query: {
      product_key: productId,
      channel: 'stable',
      current_version: currentVersion,
      platform: 'windows',
      architecture: 'x86_64',
    },
  });

  if (resp.data?.update_available) {
    console.log('New update available:', resp.data.latest_version);
    console.log('Download URL:', resp.data.artifact?.download_url);
  }
}
```
