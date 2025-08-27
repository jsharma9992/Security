import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';
import clientPromise from '@/lib/mongodb';
import { ISubdomainScan } from '@/lib/schemas';
import dns from 'dns';
import { promisify } from 'util';

const dnsLookup = promisify(dns.lookup);
const dnsResolve = promisify(dns.resolve);

const COMMON_SUBDOMAINS = [
  'www', 'mail', 'ftp', 'localhost', 'webmail', 'smtp', 'pop', 'ns1', 'ns2',
  'dns1', 'dns2', 'ns', 'dns', 'blog', 'dev', 'test', 'admin', 'api',
  'secure', 'vpn', 'sftp', 'cdn', 'app', 'shop', 'store', 'web', 'portal',
  'cloud', 'support', 'help', 'staging', 'git', 'server', 'database', 'db',
  'files', 'docs', 'wiki', 'forum', 'status', 'login', 'auth', 'static',
  'accounts', 'payment', 'user', 'checkout', 'account', 'enterprise', 'mobile',
  'adminpanel', 'management', 'supportdesk', 'intranet', 'dashboard', 'content',
  'updates', 'platform', 'analytics', 'billing', 'members', 'community', 'assets',
  'api2', 'devops', 'ci', 'cd', 'push', 'beta', 'devteam', 'engineering', 'marketing',
  'partners', 'sales', 'hr', 'legal', 'notifications', 'calendar', 'calendarapp',
  'resources', 'careers', 'docsapi', 'news', 'inbox', 'reports', 'events', 'tickets',
  'docsportal', 'company', 'affiliate', 'referral', 'services', 'shopcart', 'affiliate',
  'external', 'project', 'managementapp', 'recovery', 'reset', 'restore', 'configuration',
  'backup', 'livechat', 'survey', 'surveytool', 'product', 'knowledgebase', 'statuspage',
  'customer', 'order', 'buy', 'contact', 'service', 'supportcenter', 'myaccount', 'secureportal',
  'notification', 'faq', 'chat', 'supportchat', 'testapi', 'testserver', 'trial', 'preprod',
  'devserver', 'production', 'api1', 'apidev', 'apidocs', 'stagingserver', 'system', 'devices',
  'host', 'shopapi', 'paymentgateway', 'update', 'updateapi', 'partnersapi', 'helpcenter', 'managementportal',
  'userportal', 'profile', 'securelogin', 'fileserver', 'backend', 'proxy', 'healthcheck', 'master', 'betaapi',
  'local', 'stagingapi', 'eventlog', 'documentation', 'index', 'search', 'searchapi', 'download', 'upload',
  'cloudstorage', 'testsite', 'logs', 'enterpriseapi', 'adminpanelapi', 'tracking', 'monitoring', 'invoices',
  'devportal', 'tools', 'resourcesapi', 'get', 'private', 'accountservice', 'serviceapi', 'reviews', 'ratings',
  'share', 'social', 'integrations', 'pushnotifications', 'authentication', 'loginapi', 'logout', 'webhooks',
  'feed', 'newsfeed', 'notificationcenter', 'contentapi', 'contentdelivery', 'ticketing', 'chatbot', 'ai',
  'testing', 'beta-testing', 'research', 'performance', 'statuscheck', 'verify', 'form', 'eventtracker', 'docsserver',
  'geolocation', 'filetransfer', 'encrypted', 'api3', 'webapi', 'data', 'datawarehouse', 'userapi', 'dataexchange',
  'request', 'cloudapi', 'resourceserver', 'teams', 'privateapi', 'group', 'userdata', 'paymentapi', 'payroll', 'adminapi',
  'sync', 'pushservice', 'appserver', 'storeapi', 'loadbalancer', 'assetmanagement', 'datastorage', 'sandbox',
  'testbed', 'cloudservice', 'prodapi', 'migration', 'testplatform', 'secureapi', 'userauth', 'authservice', 'feedback',
  'performanceapi', 'logging', 'cache', 'memcache', 'databackup', 'useranalytics', 'realtime', 'pushnotificationsapi',
  'prodserver', 'userfeedback', 'datastream', 'api4', 'api5', 'billingapi', 'audit', 'systemadmin', 'adminconsole',
  'configapi', 'batch', 'webapi2', 'appupdate', 'pushapi', 'reportsapi', 'syncserver', 'inventory', 'geoapi',
  'marketingapi', 'paymentgatewayapi', 'messaging', 'errors', 'debug', 'testlogs', 'reportsportal', 'docsapi2',
  'connection', 'secureapp', 'apiservices', 'integrationsapi', 'securecheckout', 'syncapi', 'mediaserver', 'paymentservice',
  'export', 'import', 'testdashboard', 'productapi', 'multimedia', 'taskmanager', 'pushnotifications2', 'cloudbackup', 'vpnservice',
  'statistics', 'datavisualization', 'feedbackapi', 'api6', 'orderapi', 'devsandbox', 'api7', 'customerapi', 'managementservice',
  'cloudbackupapi', 'datasync', 'loadtest', 'hosting', 'monitoringapi', 'datamigration', 'errorlog', 'usermanagement',
  'usermetrics', 'fileupload', 'assetdelivery', 'contentdeliveryapi', 'cms', 'documentservice', 'editor', 'contentupload',
  'videostream', 'assetupload', 'cdnapi', 'filesync', 'vps', 'userstats', 'webapp', 'appversion', 'productdelivery', 'productlog',
  'websiteapi', 'ordertracking', 'uploadapi', 'apilog', 'streamingapi', 'deployment', 'mobileapp', 'appdeploy', 'servicehealth',
  'apphealth', 'auditlog', 'versioncontrol', 'changes', 'rollback', 'testapp', 'verification', 'productreview', 'contentapi2',
  'audiomanagement', 'datatransfer', 'usersegmentation', 'cdnapiservices', 'searchservice', 'realtimeapi', 'api8', 'cloudsync',
  'usersync', 'userlogs', 'trackingapi', 'datapipeline', 'metricsapi', 'distributedsystem', 'cloudupdate', 'datasecurity',
  'securityaudit', 'securityapi', 'appsupport', 'loginservice', 'contentmonitoring', 'devlogging', 'productapi2', 'localserver',
  'datavisualizationapi', 'orderservice', 'contentdeliveryservice', 'uploadservice', 'connectivity', 'servermonitoring', 'datadelete',
  'reportservice', 'syncengine', 'productapi3', 'userinterface', 'uiapi', 'assettracker', 'assetmanagementapi', 'productmanager',
  'socialintegration', 'inboxapi', 'customerfeedback', 'eventmanagement', 'customeronboarding', 'ordertrackingapi', 'paymentprocessing',
  'reportingservice', 'admininterface', 'cloudintegration', 'sessionmanagement', 'serverhealth', 'logmonitoring', 'paymentstatus', 'errorapi',
  'databreach', 'threatdetection', 'contentapi3', 'identitymanagement', 'fraudprevention', 'sslservice', 'securityendpoint', 'scans',
  'credentialapi', 'pen-test', 'backdoor', 'encryptservice', 'iptracking', 'malware', 'spam', 'ransomware', 'authverification', 'anonymize',
  'dbsync', 'logfiles', 'trace', 'locationtracking', 'networkmonitoring', 'datacentermanagement', 'securenetwork', 'ipapi', 'contentfilter',
  'usertracking', 'cacheapi', 'cdnservice', 'distlog', 'networkspeed', 'forwardproxy', 'reverseproxy', 'dataload', 'dnsupdate',
  'encryptedapi', 'usersession', 'transactionapi', 'sso', 'multifactor', 'iam', 'riskmanagement', 'dataprivacy', 'dataprotection'
];




const CLOUDFLARE_IP_RANGES = [
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '108.162.192.0/18',
  '131.0.72.0/22',
  '141.101.64.0/18',
  '162.158.0.0/15',
  '172.64.0.0/13',
  '173.245.48.0/20',
  '188.114.96.0/20',
  '190.93.240.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17'
];

function isIpInRange(ip: string, cidr: string): boolean {
  const [range, bits = "32"] = cidr.split("/");
  const mask = ~(2 ** (32 - parseInt(bits)) - 1);

  const ipParts = ip.split(".").map(Number);
  const rangeParts = range.split(".").map(Number);

  const ipNum = (ipParts[0] << 24) | (ipParts[1] << 16) | (ipParts[2] << 8) | ipParts[3];
  const rangeNum = (rangeParts[0] << 24) | (rangeParts[1] << 16) | (rangeParts[2] << 8) | rangeParts[3];

  return (ipNum & mask) === (rangeNum & mask);
}

function isCloudflareIp(ip: string): boolean {
  return CLOUDFLARE_IP_RANGES.some(range => isIpInRange(ip, range));
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to perform a subdomain scan' },
        { status: 401 }
      );
    }

    const data = await req.json();
    const { domain } = data;

    if (!domain) {
      return NextResponse.json(
        { error: 'Domain is required' },
        { status: 400 }
      );
    }

    const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
    if (!domainRegex.test(domain)) {
      return NextResponse.json(
        { error: 'Invalid domain format' },
        { status: 400 }
      );
    }

    const subdomainsData = await findSubdomainsWithIPs(domain);

    const client = await clientPromise;
    const db = client.db();

    const scanRecord: ISubdomainScan = {
      userId: session.user.id as string,
      domain,
      scanDate: new Date(),
      subdomains: subdomainsData.map(data => data.subdomain),
      subdomainDetails: subdomainsData.map(data => ({
        subdomain: data.subdomain,
        ipAddresses: data.ipAddresses,
        isCloudflare: data.isCloudflare
      }))
    };

    await db.collection('subdomainScans').insertOne(scanRecord);

    return NextResponse.json({
      success: true,
      domain,
      subdomains: subdomainsData
    });

  } catch (error) {
    console.error('Subdomain scan error:', error);
    return NextResponse.json(
      { error: 'An error occurred during subdomain scanning' },
      { status: 500 }
    );
  }
}

interface SubdomainData {
  subdomain: string;
  ipAddresses: string[];
  isCloudflare: boolean;
}

async function findSubdomainsWithIPs(domain: string): Promise<SubdomainData[]> {
  const foundSubdomains: SubdomainData[] = [];
  const subdomainsList: string[] = [];
  const promises: Promise<void>[] = [];

  for (const sub of COMMON_SUBDOMAINS) {
    const subdomain = `${sub}.${domain}`;

    const promise = checkSubdomain(subdomain).then(exists => {
      if (exists) {
        subdomainsList.push(subdomain);
      }
    });

    promises.push(promise);
  }

  const securityTrailsApiKey = process.env.SECURITY_TRAILS_API_KEY;
  if (securityTrailsApiKey) {
    const securityTrailsPromise = getSecurityTrailsSubdomains(domain, securityTrailsApiKey)
      .then(subdomains => {
        subdomainsList.push(...subdomains.filter(s => !subdomainsList.includes(s)));
      })
      .catch(err => {
        console.error('Security Trails API error:', err);
      });

    promises.push(securityTrailsPromise);
  }

  await Promise.all(promises);

  const ipPromises = subdomainsList.map(async (subdomain) => {
    try {
      const ipAddresses = await resolveIPs(subdomain);
      const isCloudflare = ipAddresses.some(ip => isCloudflareIp(ip));

      let cloudflareHeaders = false;
      try {
        const response = await fetch(`https://${subdomain}`, {
          method: 'HEAD',
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(3000)
        }).catch(() => null);

        if (response) {
          cloudflareHeaders = response.headers.has('cf-ray') ||
            response.headers.has('cf-cache-status') ||
            response.headers.has('cf-request-id');
        }
      } catch (error) {
        console.error('Error fetching Cloudflare headers:', error);
      }

      foundSubdomains.push({
        subdomain,
        ipAddresses,
        isCloudflare: isCloudflare || cloudflareHeaders
      });
    } catch (error) {
      foundSubdomains.push({
        subdomain,
        ipAddresses: [],
        isCloudflare: false
      });
    }
  });

  await Promise.all(ipPromises);
  return foundSubdomains;
}

async function resolveIPs(hostname: string): Promise<string[]> {
  try {
    const addresses = await dnsResolve(hostname, 'A').catch(() => []);
    if (addresses.length > 0) {
      return addresses;
    }

    const address = await dnsLookup(hostname);
    return [address.address];
  } catch (error) {
    return [];
  }
}

async function checkSubdomain(subdomain: string): Promise<boolean> {
  try {
    const result = await dnsLookup(subdomain).catch(() => null);
    if (result) return true;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(`https://${subdomain}`, {
      method: 'HEAD',
      signal: controller.signal,
    }).catch(() => null);

    clearTimeout(timeoutId);
    return response !== null;
  } catch (error) {
    return false;
  }
}

async function getSecurityTrailsSubdomains(domain: string, apiKey: string): Promise<string[]> {
  try {
    const response = await fetch(`https://api.securitytrails.com/v1/domain/${domain}/subdomains`, {
      headers: {
        'APIKEY': apiKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) return [];

    const data = await response.json();

    if (!data.subdomains || !Array.isArray(data.subdomains)) {
      return [];
    }

    return data.subdomains.map((sub: string) => `${sub}.${domain}`);
  } catch (error) {
    console.error('Security Trails API error:', error);
    return [];
  }
}