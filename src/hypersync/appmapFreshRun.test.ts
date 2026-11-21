/**
 * Fresh-run scenario tests for the AppMap analysis.
 *
 * The first analysis found that a vendor which repeats its paging cursor makes
 * the SDK collect the same rows over and over (findings #1 and #2). These tests
 * drive the paging schemes it did not: a next-page URL (tokenType 'url'), and
 * page-number paging against a vendor that ignores the page number.
 *
 * They run RestDataSourceBase with the real ApiClient against mock vendor
 * services: HTTP servers on 127.0.0.1. No real vendor, account or Hyperproof
 * service is used. Each test asserts what a caller should see, so a failing
 * test is a finding. The control tests pass and show the mocks work.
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

// The SDK's egress guard resolves every vendor host over DNS-over-HTTPS and refuses
// private addresses, which is right in production. The mock vendors run on this
// machine, so for this file only, the guard's resolver answers their two hostnames
// with 127.0.0.1; every other name goes through the real resolver, and the rest of
// the guard runs unchanged.
const VENDOR_HOST = 'mock-vendor.test';
const OTHER_HOST = 'mock-other-host.test';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ssrfGuard = require('@hyperproof/integration-sdk/lib/util/ssrfGuard');
const realResolveSafeAddresses = ssrfGuard.resolveSafeAddresses;
beforeAll(() => {
  jest
    .spyOn(ssrfGuard, 'resolveSafeAddresses')
    .mockImplementation(async (hostname: unknown) =>
      hostname === VENDOR_HOST || hostname === OTHER_HOST ? ['127.0.0.1'] : realResolveSafeAddresses(hostname)
    );
});

const ADA = { id: 'u1', name: 'Ada' };
const GRACE = { id: 'u2', name: 'Grace' };

type Seen = { url: string; authorization?: string };

/** A mock HTTP service that records each request and answers with `reply`. */
class MockService {
  public seen: Seen[] = [];
  private server: Server;

  constructor(
    private host: string,
    private reply: (url: URL, count: number) => unknown
  ) {
    this.server = createServer((req: IncomingMessage, res: ServerResponse) => {
      this.seen.push({ url: req.url ?? '', authorization: req.headers['authorization'] });
      const body = this.reply(new URL(req.url ?? '/', 'http://x'), this.seen.length);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    });
  }

  async start(): Promise<string> {
    await new Promise<void>(resolve => this.server.listen(0, '127.0.0.1', resolve));
    return `http://${this.host}:${(this.server.address() as AddressInfo).port}`;
  }

  stop() {
    this.server.close();
  }
}

function nextUrlDataSet(): IDataSet {
  return {
    url: 'users',
    method: 'GET',
    description: 'Users',
    result: 'array',
    property: 'users',
    pagingScheme: {
      type: 'nextToken',
      request: {},
      response: { nextToken: 'next' },
      pageUntil: 'noNextToken',
      tokenType: 'url',
      level: 'connector'
    }
  } as unknown as IDataSet;
}

function pageBasedDataSet(): IDataSet {
  return {
    url: 'users',
    method: 'GET',
    description: 'Users',
    result: 'array',
    property: 'users',
    pagingScheme: {
      type: 'pageBased',
      request: { pageParameter: 'page', pageStartingValue: 1, limitParameter: 'limit', limitValue: 2 },
      pageUntil: 'noDataLeft',
      level: 'connector'
    }
  } as unknown as IDataSet;
}

function dataSource(baseUrl: string, dataSet: IDataSet): RestDataSourceBase {
  const config = { baseUrl, dataSets: { users: dataSet } } as unknown as IRestDataSourceConfig<IDataSet>;
  const source = new RestDataSourceBase(config, {}, { Authorization: `Bearer ${TOKEN}` });
  source.setRetryCount(0);
  return source;
}

describe('Hypersync fresh run: next-page URLs and page numbers', () => {
  const services: MockService[] = [];
  afterEach(() => {
    services.splice(0).forEach(s => s.stop());
  });

  async function start(host: string, reply: (url: URL, count: number) => unknown) {
    const service = new MockService(host, reply);
    services.push(service);
    return { service, url: await service.start() };
  }

  // --- Next-page URL (tokenType 'url') ----------------------------------------

  it('control: follows a next-page URL on the same vendor host', async () => {
    let vendorUrl = '';
    const { service: vendor, url } = await start(VENDOR_HOST, u =>
      u.searchParams.get('after') ? { users: [GRACE], next: null } : { users: [ADA], next: `${vendorUrl}/users?after=u1` }
    );
    vendorUrl = url;
    const result: any = await dataSource(url, nextUrlDataSet()).getData('users');
    expect(result.data).toEqual([ADA, GRACE]);
    expect(vendor.seen.map(s => s.url)).toEqual(['/users', '/users?after=u1']);
  });

  it('does not send the vendor token to a host named in a next-page URL', async () => {
    const { service: other, url: otherUrl } = await start(OTHER_HOST, () => ({ users: [GRACE], next: null }));
    const { url } = await start(VENDOR_HOST, () => ({ users: [ADA], next: `${otherUrl}/collect` }));
    try {
      await dataSource(url, nextUrlDataSet()).getData('users');
    } catch {
      // Refusing the other host is an acceptable outcome; the assertion below is what matters.
    }
    const leaked = other.seen.filter(s => s.authorization?.includes(TOKEN));
    expect(leaked).toEqual([]);
  });

  // --- Page numbers against a vendor that ignores them -------------------------

  it('control: page-number paging collects each page once', async () => {
    const { service: vendor, url } = await start(VENDOR_HOST, u =>
      u.searchParams.get('page') === '1' ? { users: [ADA, GRACE] } : { users: [] }
    );
    const result: any = await dataSource(url, pageBasedDataSet()).getData('users');
    expect(result.data).toEqual([ADA, GRACE]);
    expect(vendor.seen.length).toBe(2);
  });

  it('page-number paging stops when the vendor sends the same page again', async () => {
    // The vendor ignores ?page= and returns the same full page. The mock ends the list after
    // 1,000 requests only so the test finishes: the SDK has no limit of its own (an unbounded
    // version of this mock reached page 2,795 in the 5-second test timeout).
    const { service: vendor, url } = await start(VENDOR_HOST, (_u, count) =>
      count < 1000 ? { users: [ADA, GRACE] } : { users: [] }
    );
    const result: any = await dataSource(url, pageBasedDataSet()).getData('users');
    const adaCopies = (result.data as any[]).filter(u => u.id === ADA.id).length;
    expect({ requests: vendor.seen.length, adaCopies }).toEqual({ requests: 2, adaCopies: 1 });
  }, 60000);
});
