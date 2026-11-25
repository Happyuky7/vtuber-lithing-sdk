# Network

`api.network.request()` sends HTTP requests from the application itself (Rust) instead of from the WebView. That means:

- **No CORS.** Local apps and devices rarely send CORS headers; their replies are readable anyway.
- **Works on Android**, including plain `http://` to LAN devices, which Android blocks for WebView code (cleartext traffic).
- **Limited reach.** Only the local network and the hosts your manifest declares and the user approved.

```json
"capabilities": ["network"],
"network": ["*.example-device.com"]
```

The `network` field is optional: without it you can still reach the local network.

## API

```ts
api.network.request(options: NetworkRequest): Promise<NetworkResponse>;
api.network.isAllowed(url: string): boolean;

interface NetworkRequest {
  url: string;                       // http: or https:
  method?: 'GET' | 'HEAD' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS'; // GET, or POST with a body
  headers?: Record<string, string>;
  body?: string | Uint8Array | ArrayBuffer | object; // objects are sent as JSON
  timeoutMs?: number;                // 100–30000, default 10000
}

interface NetworkResponse {
  url: string; status: number; ok: boolean;
  headers: Readonly<Record<string, string>>; // lower-case names
  body: Uint8Array;
  text(): string;
  json<T = unknown>(): T;
}
```

A body that is not a string or bytes is serialized with `JSON.stringify` and gets `Content-Type: application/json` unless you set one. Any status (404, 500…) resolves normally; check `ok` or `status`.

## What can be reached

| Allowed | Examples |
| --- | --- |
| `localhost` and `127.0.0.0/8` | `http://127.0.0.1:20010/`, `http://localhost:8080/` |
| `::1` | `http://[::1]:8080/` |
| Private IPv4: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | `http://192.168.1.44:34567/` |
| The same addresses as IPv4-mapped IPv6 | `http://[::ffff:192.168.1.2]/` |
| mDNS names ending in `.local` | `http://printer.local/` |
| Manifest `network` hosts the user approved | `api.example.com` exactly; `*.example.com` for any subdomain |

Everything else is `blocked`: public IPs, other IPv6 addresses, link-local `169.254.x.x`, hostnames you did not declare, and schemes other than `http`/`https`. Hostnames are checked as written; a declared host is allowed whatever it resolves to, and an undeclared one is refused even if it resolves to your LAN. `isAllowed(url)` applies the same rules without sending anything.

Declared hosts are shown in the consent dialog when the user enables your extension; see [Manifest](manifest.md#network).

## Limits

| Limit | Value |
| --- | --- |
| Request body | 1 MiB |
| Response body | 8 MiB (`too-large` beyond) |
| Timeout | 100–30000 ms for the whole request, default 10000 |
| Concurrent requests | 8 per extension (`busy` beyond) |
| Redirects | Never followed: the 3xx response is returned |
| Proxy | None; system proxy settings are ignored |
| Credentials in the URL | Refused; send an `Authorization` header |
| GET/HEAD with a body | Refused |
| Headers set by the host | `host`, `content-length`, `connection`, `transfer-encoding`, `upgrade`, `te`, `trailer`, `keep-alive`, `expect`, `proxy-*` (setting one is `invalid`); at most 64 headers |

Redirects are not followed so a LAN device cannot bounce a request to an arbitrary internet host.

## Errors

`request()` rejects with a `NetworkError`, an `Error` with a `code`:

| `code` | Meaning |
| --- | --- |
| `blocked` | The URL is outside the rules above. |
| `invalid` | Bad URL, method, header or body. |
| `too-large` | Request or response over the limit. |
| `timeout` | No complete answer within `timeoutMs`. |
| `unreachable` | DNS, connection or TLS failure. |
| `busy` | Eight requests are already running. |
| `unsupported` | No native backend, for example the app opened in a plain browser. |

```ts
import { isNetworkError } from 'vtuber-lithing-sdk';

try {
  const response = await this.api.network.request({ url: 'http://192.168.1.50/status', timeoutMs: 3000 });
  if (response.ok) this.show(response.json<{ battery: number }>().battery);
} catch (error) {
  if (isNetworkError(error) && error.code === 'timeout') this.showOffline();
  else throw error;
}
```

## Example: a JSON API on the LAN

```ts
import { VtuberTrackingExtension } from 'vtuber-lithing-sdk';

export class LightBridge extends VtuberTrackingExtension {
  protected override onActivate(): void {
    this.api.capabilities.require('network');
    this.listen('stream-event', (event) => {
      if (event.type !== 'raid') return;
      void this.api.network.request({
        url: 'http://192.168.1.20/api/scene',
        method: 'PUT',
        body: { scene: 'party', seconds: 30 }
      }).catch((error) => this.api.log('Light bridge failed', error));
    });
  }
}

export const extension = new LightBridge();
```

## Stopping a device on exit

`network.request()` keeps working inside `onDeactivate()` and your cleanups, and the application waits for them when the window closes (up to 3 s), so a stop command still goes out:

```ts
protected override async onDeactivate(): Promise<void> {
  await this.api.network.request({ url: 'http://192.168.1.20/api/stop', method: 'POST', timeoutMs: 2000 }).catch(() => undefined);
}
```

## HTTPS

Certificates are checked against the public web PKI (Mozilla's root list). A device on your LAN with a self-signed certificate fails with `unreachable`; use its plain `http://` port, or a vendor domain with a real certificate that resolves to the LAN address (declare it in `network`).

## Security model

The rules are enforced in the application's native code, not only in this API. They are a consent and policy boundary, not a sandbox: extensions run inside the application's WebView with the same access as the application, as the [Plugin Policy](https://github.com/Happyuky7/Vtuber-Lithing/blob/master/PLUGIN_POLICY.md) explains. Declare every host you contact, keep requests to what your feature needs, and say in your README what you send where.
