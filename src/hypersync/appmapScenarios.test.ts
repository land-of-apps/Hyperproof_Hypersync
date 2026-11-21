/**
 * Scenario tests written for the AppMap runtime analysis.
 *
 * They run RestDataSourceBase with the real ApiClient against a fake vendor
 * service: an HTTP server on 127.0.0.1 that answers a paged user list. No real
 * vendor, account or Hyperproof service is used. Each test asserts what a
 * caller should see. Three fail on this revision on purpose; they point to the
 * two findings in appmap-analysis/REPORT.md.
 */
import { RestDataSourceBase } from './RestDataSourceBase';

import { IRestDataSourceConfig, IDataSet } from '@hyperproof/hypersync-models';
import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';

jest.mock('@hyperproof/integration-sdk', () => ({
  ...jest.requireActual('@hyperproof/integration-sdk'),
  Logger: { log: jest.fn(), error: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() }
}));


const TOKEN = 'vendor-token-not-a-real-secret';

// The SDK's egress guard (integration-sdk ssrfGuard) resolves every vendor host over
// DNS-over-HTTPS and refuses private or reserved addresses, which is right in
// production. The fake vendor runs on this machine, so for this file only the guard's
// resolver answers its one hostname with 127.0.0.1; every other name goes through the
// real resolver, and the rest of the guard (scheme check, IP-literal check, address
// pinning) runs unchanged.
const VENDOR_HOST = 'fake-vendor.test';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ssrfGuard = require('@hyperproof/integration-sdk/lib/util/ssrfGuard');
const realResolveSafeAddresses = ssrfGuard.resolveSafeAddresses;
beforeAll(() => {
  jest
    .spyOn(ssrfGuard, 'resolveSafeAddresses')
    .mockImplementation(async (hostname: unknown) =>
      hostname === VENDOR_HOST ? ['127.0.0.1'] : realResolveSafeAddresses(hostname)
    );
});
const ADA = { id: 'u1', name: 'Ada' };
const GRACE = { id: 'u2', name: 'Grace' };

type Mode = 'normal' | 'repeat-cursor' | 'rate-limit' | 'reject-token' | 'not-json';

/** A fake vendor: GET /users answers one user per page with a `next` cursor. */
class FakeVendor {
  public requests: string[] = [];
  public mode: Mode = 'normal';
  public repeats = 25; // repeat-cursor mode: total pages served before the cursor finally ends
  private server: Server;

  constructor() {
    this.server = createServer((req: IncomingMessage, res: ServerResponse) => this.answer(req, res));
  }

  async start(): Promise<string> {
    await new Promise<void>(resolve => this.server.listen(0, '127.0.0.1', resolve));
    return `http://${VENDOR_HOST}:${(this.server.address() as AddressInfo).port}`;
  }

  stop() {
    this.server.close();
  }

  private answer(req: IncomingMessage, res: ServerResponse) {
    this.requests.push(req.url ?? '');
    const cursor = new URL(req.url ?? '/', 'http://x').searchParams.get('cursor');
    const json = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
      res.end(JSON.stringify(body));
    };
    switch (this.mode) {
      case 'rate-limit':
        return json(429, { message: 'slow down' }, { 'Retry-After': '30' });
      case 'reject-token':
        return json(401, { message: 'invalid token' });
      case 'not-json':
        res.writeHead(200, { 'Content-Type': 'text/html' });
        return res.end('<html>maintenance</html>');
      case 'repeat-cursor': {
        // The vendor keeps answering page2 with the same user and the same cursor.
        if (!cursor) return json(200, { users: [ADA], next: 'page2' });
        return json(200, { users: [ADA], next: this.requests.length < this.repeats ? 'page2' : null });
      }
      default:
        if (!cursor) return json(200, { users: [ADA], next: 'page2' });
        return json(200, { users: [GRACE], next: null });
    }
  }
}

function usersDataSet(level: 'connector' | 'job'): IDataSet {
  return {
    url: 'users',
    method: 'GET',
    description: 'Users',
    result: 'array',
    property: 'users',
    pagingScheme: {
      type: 'nextToken',
      request: { tokenParameter: 'cursor' },
      response: { nextToken: 'next' },
      pageUntil: 'noNextToken',
      tokenType: 'token',
      level
    }
  } as unknown as IDataSet;
}

function dataSource(baseUrl: string): RestDataSourceBase {
  const config = {
    baseUrl,
    dataSets: { pickerUsers: usersDataSet('connector'), proofUsers: usersDataSet('job') }
  } as unknown as IRestDataSourceConfig<IDataSet>;
  const source = new RestDataSourceBase(config, {}, { Authorization: `Bearer ${TOKEN}` });
  source.setRetryCount(0);
  return source;
}

/** Follow job-level pages the way a sync does: call again with each nextPage. */
async function runJobLevelSync(source: RestDataSourceBase, maxCalls = 100) {
  const users: any[] = [];
  const pages: (string | undefined)[] = [];
  let page: string | undefined;
  for (let i = 0; i < maxCalls; i++) {
    const result: any = await source.getData('proofUsers', {}, page);
    users.push(...(result.data?.users ?? result.data ?? []));
    pages.push(result.nextPage);
    if (!result.nextPage) break;
    page = result.nextPage;
  }
  return { users, pages };
}

describe('Hypersync data source against a fake vendor', () => {
  let vendor: FakeVendor;
  let baseUrl: string;

  beforeEach(async () => {
    vendor = new FakeVendor();
    baseUrl = await vendor.start();
  });
  afterEach(() => vendor.stop());

  // --- What works -----------------------------------------------------------

  it('collects every page once when the vendor pages normally', async () => {
    const result: any = await dataSource(baseUrl).getData('pickerUsers');
    expect(result.data).toEqual([ADA, GRACE]);
  });

  it('reports a rate limit instead of returning partial data', async () => {
    vendor.mode = 'rate-limit';
    const error = await dataSource(baseUrl).getData('pickerUsers').catch(e => e);
    expect(error?.status ?? error?.statusCode).toBe(429);
  });

  it('reports a rejected token without showing the token', async () => {
    vendor.mode = 'reject-token';
    const error = await dataSource(baseUrl).getData('pickerUsers').catch(e => e);
    expect(error).toBeDefined();
    expect(String(error?.message ?? error)).toMatch(/401|invalid token/);
    expect(JSON.stringify(error) + String(error?.message)).not.toContain(TOKEN);
  });

  it('reports a reply that is not data as an error', async () => {
    vendor.mode = 'not-json';
    await expect(dataSource(baseUrl).getData('pickerUsers')).rejects.toThrow(/JSON/);
  });

  // --- Findings: these fail on this revision ----------------------------------

  it('lists each user once in the picker when the vendor repeats its cursor', async () => {
    vendor.mode = 'repeat-cursor';
    const result: any = await dataSource(baseUrl).getData('pickerUsers');
    expect(result.data).toEqual([ADA]);
  });

  it('stops paging the picker when the cursor stops changing', async () => {
    vendor.mode = 'repeat-cursor';
    await dataSource(baseUrl).getData('pickerUsers').catch(e => {
      // Refusing a repeated cursor is a correct answer; any other error is not.
      if (!/cursor|page|repeat/i.test(String(e?.message))) throw e;
    });
    // One request for page 1 and one for page2; asking again for the same cursor gets nothing new.
    expect(vendor.requests.length).toBeLessThanOrEqual(2);
  });

  it('lists each user once in a proof when the vendor repeats its cursor', async () => {
    vendor.mode = 'repeat-cursor';
    const { users } = await runJobLevelSync(dataSource(baseUrl)).catch(e => {
      // Refusing a repeated cursor is a correct answer; any other error is not.
      if (!/cursor|page|repeat/i.test(String(e?.message))) throw e;
      return { users: [ADA] };
    });
    expect(users).toEqual([ADA]);
  });
});
