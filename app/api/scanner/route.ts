import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/options';
import getMongoClientPromise from '@/lib/mongodb';
import { ICVEFinding, IScan, ITechnology } from '@/lib/schemas';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'You must be logged in to perform a scan' },
        { status: 401 }
      );
    }
    
    const data = await req.json();
    const { url } = data;
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }
    
    try {
      new URL(url);
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }
    
    const client = await getMongoClientPromise();
    const db = client.db();
    
    const scan: IScan = {
      userId: session.user.id as string,
      url,
      scanDate: new Date(),
      status: 'in_progress',
      progress: 0,
      totalTechnologies: 0,
      technologies: []
    };
    
    const result = await db.collection('scans').insertOne(scan);
    const scanId = result.insertedId;
    
    const technologies = await performScan(url);
    
    await db.collection('scans').updateOne(
      { _id: scanId },
      {
        $set: {
          status: 'completed',
          progress: 100,
          totalTechnologies: technologies.length,
          technologies
        }
      }
    );
    
    return NextResponse.json({
      success: true,
      scanId: scanId.toString(),
      url,
      technologies
    });
    
  } catch (error) {
    console.error('Scan error:', error);
    return NextResponse.json(
      { error: 'An error occurred while scanning the website' },
      { status: 500 }
    );
  }
}

// =============================================================================
//  Free self-hosted technology detection engine
//  No paid API required — analyses HTML + HTTP headers directly
// =============================================================================

interface FetchedPage {
  html: string;
  headers: Record<string, string>;
  scripts: string[];
  metas: Record<string, string>;
  links: string[];
  generators: string[];
}

const CVE_LOOKUP_CACHE = new Map<string, ICVEFinding[]>();
const CVE_LOOKUP_LIMIT = 5;

async function fetchPage(targetUrl: string): Promise<FetchedPage> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      signal: controller.signal,
      redirect: 'follow',
    });

    clearTimeout(timeoutId);
    const html = await response.text();

    // Extract headers
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    // Extract script src attributes
    const scriptRegex = /<script[^>]+src=["']([^"']+)["']/gi;
    const scripts: string[] = [];
    let match;
    while ((match = scriptRegex.exec(html)) !== null) {
      scripts.push(match[1]);
    }

    // Extract meta tags
    const metas: Record<string, string> = {};
    const metaRegex = /<meta[^>]+(?:name|property|http-equiv)=["']([^"']+)["'][^>]+content=["']([^"']*?)["']/gi;
    while ((match = metaRegex.exec(html)) !== null) {
      metas[match[1].toLowerCase()] = match[2];
    }
    // Also handle reversed attribute order: content before name
    const metaRegex2 = /<meta[^>]+content=["']([^"']*?)["'][^>]+(?:name|property|http-equiv)=["']([^"']+)["']/gi;
    while ((match = metaRegex2.exec(html)) !== null) {
      metas[match[2].toLowerCase()] = match[1];
    }

    // Extract link hrefs (stylesheets, etc.)
    const linkRegex = /<link[^>]+href=["']([^"']+)["']/gi;
    const links: string[] = [];
    while ((match = linkRegex.exec(html)) !== null) {
      links.push(match[1]);
    }

    // Extract generator meta tags
    const generators: string[] = [];
    const genRegex = /<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/gi;
    while ((match = genRegex.exec(html)) !== null) {
      generators.push(match[1]);
    }
    const genRegex2 = /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']generator["']/gi;
    while ((match = genRegex2.exec(html)) !== null) {
      generators.push(match[1]);
    }

    return { html, headers, scripts, metas, links, generators };
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

// Technology fingerprint database
interface TechFingerprint {
  name: string;
  category: string;
  // Match patterns
  html?: RegExp[];
  headers?: { [key: string]: RegExp };
  scripts?: RegExp[];
  metas?: { [key: string]: RegExp };
  links?: RegExp[];
  generators?: RegExp[];
  // Optional
  versionPatterns?: RegExp[];
  details?: string;
}

const TECH_FINGERPRINTS: TechFingerprint[] = [
  // ─── JavaScript Frameworks & Libraries ─────────────────────────────
  {
    name: 'React',
    category: 'JavaScript Frameworks',
    html: [/data-reactroot/i, /data-reactid/i, /__NEXT_DATA__/i, /react\.production/i],
    scripts: [/react[\.\-](?:dom)?[\.\-]?(?:production|development)?/i, /react\.min\.js/i],
    details: 'A JavaScript library for building user interfaces',
  },
  {
    name: 'Next.js',
    category: 'JavaScript Frameworks',
    html: [/__NEXT_DATA__/i, /_next\/static/i, /_next\/image/i],
    scripts: [/_next\/static/i, /chunks\/framework/i],
    metas: { 'next-head-count': /\d+/ },
    details: 'React framework for production',
  },
  {
    name: 'Vue.js',
    category: 'JavaScript Frameworks',
    html: [/data-v-[a-f0-9]+/i, /v-cloak/i, /data-server-rendered/i, /__vue/i],
    scripts: [/vue[\.\-]?(?:\.runtime)?\.(?:min\.)?(?:js|mjs)/i],
    details: 'Progressive JavaScript framework',
  },
  {
    name: 'Nuxt.js',
    category: 'JavaScript Frameworks',
    html: [/__nuxt/i, /_nuxt\//i, /nuxt-link/i],
    scripts: [/_nuxt\//i],
    details: 'Vue.js framework for server-side rendering',
  },
  {
    name: 'Angular',
    category: 'JavaScript Frameworks',
    html: [/ng-version/i, /ng-app/i, /ng-controller/i, /\[ngClass\]/i, /\*ngIf/i],
    scripts: [/angular[\.\-]?(?:\.min)?\.js/i, /zone\.js/i],
    details: 'Platform for building mobile and desktop web apps',
  },
  {
    name: 'Svelte',
    category: 'JavaScript Frameworks',
    html: [/svelte-[a-z0-9]+/i, /__svelte/i],
    scripts: [/svelte/i],
    details: 'Cybernetically enhanced web apps',
  },
  {
    name: 'jQuery',
    category: 'JavaScript Libraries',
    scripts: [/jquery[\.\-]?(?:\d)?[\.\-]?(?:min)?\.js/i],
    html: [/jquery/i],
    details: 'Fast, small, and feature-rich JavaScript library',
  },
  {
    name: 'Lodash',
    category: 'JavaScript Libraries',
    scripts: [/lodash[\.\-]?(?:min)?\.js/i],
    details: 'Utility library for JavaScript',
  },
  {
    name: 'Moment.js',
    category: 'JavaScript Libraries',
    scripts: [/moment[\.\-]?(?:min)?\.js/i, /moment-with-locales/i],
    details: 'Date manipulation library',
  },
  {
    name: 'Gatsby',
    category: 'JavaScript Frameworks',
    html: [/___gatsby/i, /gatsby-/i],
    metas: { 'generator': /Gatsby/i },
    details: 'React-based static site generator',
  },
  {
    name: 'Remix',
    category: 'JavaScript Frameworks',
    html: [/__remix/i, /remix-run/i],
    details: 'Full stack web framework',
  },
  {
    name: 'Astro',
    category: 'JavaScript Frameworks',
    html: [/astro-island/i, /astro-slot/i],
    metas: { 'generator': /Astro/i },
    details: 'The web framework for content-driven websites',
  },

  // ─── CSS Frameworks ────────────────────────────────────────────────
  {
    name: 'Bootstrap',
    category: 'CSS Frameworks',
    html: [/class="[^"]*\b(?:container-fluid|col-(?:xs|sm|md|lg|xl)-\d|navbar-(?:expand|collapse))\b/i],
    scripts: [/bootstrap[\.\-]?(?:\.bundle)?(?:\.min)?\.js/i],
    links: [/bootstrap[\.\-]?(?:\.min)?\.css/i],
    details: 'CSS framework for responsive design',
  },
  {
    name: 'Tailwind CSS',
    category: 'CSS Frameworks',
    html: [/class="[^"]*\b(?:flex|grid|bg-|text-|p-|m-|w-|h-|rounded-|shadow-)\b/i],
    links: [/tailwind/i],
    details: 'Utility-first CSS framework',
  },
  {
    name: 'Material UI',
    category: 'CSS Frameworks',
    html: [/MuiButton|MuiCard|MuiPaper|MuiTypography|mui-/i],
    scripts: [/material-ui|@mui/i],
    details: 'React components implementing Material Design',
  },
  {
    name: 'Foundation',
    category: 'CSS Frameworks',
    links: [/foundation[\.\-]?(?:\.min)?\.css/i],
    html: [/class="[^"]*\b(?:small-\d|medium-\d|large-\d|callout|reveal)\b/i],
    details: 'Responsive front-end framework',
  },
  {
    name: 'Bulma',
    category: 'CSS Frameworks',
    links: [/bulma[\.\-]?(?:\.min)?\.css/i],
    html: [/class="[^"]*\b(?:is-primary|is-info|is-success|is-warning|is-danger|hero-body|notification)\b/i],
    details: 'Modern CSS framework based on Flexbox',
  },

  // ─── CMS ───────────────────────────────────────────────────────────
  {
    name: 'WordPress',
    category: 'CMS',
    html: [/wp-content/i, /wp-includes/i, /wp-json/i],
    metas: { 'generator': /WordPress/i },
    links: [/wp-content\/themes/i, /wp-content\/plugins/i],
    details: 'Content management system',
  },
  {
    name: 'Drupal',
    category: 'CMS',
    html: [/Drupal\.settings/i, /drupal\.js/i, /sites\/default\/files/i],
    metas: { 'generator': /Drupal/i },
    headers: { 'x-generator': /Drupal/i, 'x-drupal-cache': /.*/ },
    details: 'Content management framework',
  },
  {
    name: 'Joomla',
    category: 'CMS',
    html: [/\/media\/jui\/js/i, /\/templates\/system/i],
    metas: { 'generator': /Joomla/i },
    details: 'Content management system',
  },
  {
    name: 'Wix',
    category: 'CMS',
    html: [/wix\.com/i, /wixstatic\.com/i, /_wix_browser_sess/i, /X-Wix/i],
    scripts: [/static\.parastorage\.com/i, /static\.wixstatic\.com/i],
    details: 'Cloud-based web development platform',
  },
  {
    name: 'Squarespace',
    category: 'CMS',
    html: [/squarespace\.com/i, /sqsp\.net/i, /squarespace-cdn/i],
    scripts: [/assets\.squarespace\.com/i],
    metas: { 'generator': /Squarespace/i },
    details: 'Website builder and hosting platform',
  },
  {
    name: 'Ghost',
    category: 'CMS',
    html: [/ghost-/i],
    metas: { 'generator': /Ghost/i },
    details: 'Publishing platform for professional bloggers',
  },
  {
    name: 'Webflow',
    category: 'CMS',
    html: [/webflow\.com/i, /wf-page/i, /w-nav/i],
    scripts: [/webflow\.js/i],
    metas: { 'generator': /Webflow/i },
    details: 'Visual web design and CMS platform',
  },
  {
    name: 'Shopify',
    category: 'E-commerce',
    html: [/cdn\.shopify\.com/i, /Shopify\.theme/i, /myshopify\.com/i],
    scripts: [/cdn\.shopify\.com/i],
    metas: { 'shopify-checkout-api-token': /.*/ },
    details: 'E-commerce platform',
  },
  {
    name: 'WooCommerce',
    category: 'E-commerce',
    html: [/woocommerce/i, /wc-block/i, /wc_cart/i],
    scripts: [/woocommerce/i],
    metas: { 'generator': /WooCommerce/i },
    details: 'WordPress e-commerce plugin',
  },
  {
    name: 'Magento',
    category: 'E-commerce',
    html: [/Mage\.Cookies/i, /mage\/cookies/i, /magento/i],
    scripts: [/mage\/requirejs/i],
    details: 'Open-source e-commerce platform',
  },
  {
    name: 'PrestaShop',
    category: 'E-commerce',
    html: [/prestashop/i],
    metas: { 'generator': /PrestaShop/i },
    details: 'Open-source e-commerce solution',
  },
  {
    name: 'BigCommerce',
    category: 'E-commerce',
    html: [/bigcommerce\.com/i, /cdn\.bcapp/i],
    details: 'E-commerce platform',
  },

  // ─── Analytics & Marketing ─────────────────────────────────────────
  {
    name: 'Google Analytics',
    category: 'Analytics',
    html: [/google-analytics\.com\/analytics/i, /googletagmanager\.com/i, /gtag\(/i, /UA-\d+-\d+/i, /G-[A-Z0-9]+/],
    scripts: [/google-analytics\.com/i, /googletagmanager\.com\/gtag/i],
    details: 'Web analytics service by Google',
  },
  {
    name: 'Google Tag Manager',
    category: 'Tag Managers',
    html: [/googletagmanager\.com\/gtm\.js/i, /GTM-[A-Z0-9]+/],
    scripts: [/googletagmanager\.com\/gtm\.js/i],
    details: 'Tag management system by Google',
  },
  {
    name: 'Facebook Pixel',
    category: 'Analytics',
    html: [/connect\.facebook\.net\/en_US\/fbevents/i, /fbq\(/i],
    scripts: [/connect\.facebook\.net/i],
    details: 'Facebook conversion tracking & audience building',
  },
  {
    name: 'Hotjar',
    category: 'Analytics',
    html: [/hotjar\.com/i, /static\.hotjar\.com/i],
    scripts: [/static\.hotjar\.com/i],
    details: 'Behavior analytics and feedback tool',
  },
  {
    name: 'Mixpanel',
    category: 'Analytics',
    scripts: [/cdn\.mxpnl\.com/i, /mixpanel/i],
    details: 'Product analytics platform',
  },
  {
    name: 'Segment',
    category: 'Analytics',
    scripts: [/cdn\.segment\.com/i, /analytics\.js/i],
    details: 'Customer data platform',
  },
  {
    name: 'Plausible',
    category: 'Analytics',
    scripts: [/plausible\.io/i],
    details: 'Privacy-friendly analytics',
  },
  {
    name: 'Matomo',
    category: 'Analytics',
    scripts: [/matomo\.js/i, /piwik\.js/i],
    html: [/_paq\.push/i],
    details: 'Open-source web analytics',
  },
  {
    name: 'Clarity',
    category: 'Analytics',
    scripts: [/clarity\.ms/i],
    html: [/clarity/i],
    details: 'Microsoft Clarity behavioral analytics',
  },
  {
    name: 'HubSpot',
    category: 'Marketing Automation',
    scripts: [/js\.hs-scripts\.com/i, /js\.hubspot\.com/i, /hbspt\.forms/i],
    html: [/hs-script-loader/i],
    details: 'Inbound marketing and sales platform',
  },
  {
    name: 'Mailchimp',
    category: 'Marketing Automation',
    html: [/mailchimp\.com/i, /mc\.us\d+\.list-manage\.com/i, /chimpstatic\.com/i],
    scripts: [/chimpstatic\.com/i],
    details: 'Email marketing platform',
  },
  {
    name: 'Intercom',
    category: 'Live Chat',
    scripts: [/widget\.intercom\.io/i, /intercom/i],
    html: [/intercom-/i],
    details: 'Customer messaging platform',
  },
  {
    name: 'Zendesk',
    category: 'Live Chat',
    scripts: [/static\.zdassets\.com/i, /zendesk\.com/i],
    details: 'Customer service software',
  },
  {
    name: 'Crisp',
    category: 'Live Chat',
    scripts: [/client\.crisp\.chat/i],
    details: 'Customer messaging platform',
  },
  {
    name: 'Tawk.to',
    category: 'Live Chat',
    scripts: [/embed\.tawk\.to/i],
    details: 'Free live chat software',
  },
  {
    name: 'Drift',
    category: 'Live Chat',
    scripts: [/js\.driftt\.com/i, /drift\.com/i],
    details: 'Conversational marketing platform',
  },

  // ─── CDN & Hosting ─────────────────────────────────────────────────
  {
    name: 'Cloudflare',
    category: 'CDN',
    headers: { 'cf-ray': /.*/, 'cf-cache-status': /.*/, 'server': /cloudflare/i },
    details: 'CDN and DDoS protection',
  },
  {
    name: 'Fastly',
    category: 'CDN',
    headers: { 'x-served-by': /cache/i, 'x-cache': /.*/, 'via': /varnish/i },
    details: 'Edge cloud platform',
  },
  {
    name: 'Amazon CloudFront',
    category: 'CDN',
    headers: { 'x-amz-cf-id': /.*/, 'x-amz-cf-pop': /.*/, 'via': /CloudFront/i },
    details: 'Amazon Web Services CDN',
  },
  {
    name: 'Akamai',
    category: 'CDN',
    headers: { 'x-akamai-transformed': /.*/, 'server': /AkamaiGHost/i },
    details: 'Content delivery network',
  },
  {
    name: 'Vercel',
    category: 'Hosting',
    headers: { 'x-vercel-id': /.*/, 'x-vercel-cache': /.*/, 'server': /Vercel/i },
    details: 'Frontend cloud platform',
  },
  {
    name: 'Netlify',
    category: 'Hosting',
    headers: { 'x-nf-request-id': /.*/, 'server': /Netlify/i },
    details: 'Web hosting and automation platform',
  },
  {
    name: 'AWS',
    category: 'Hosting',
    headers: { 'x-amzn-requestid': /.*/, 'server': /AmazonS3|awselb/i },
    details: 'Amazon Web Services cloud platform',
  },
  {
    name: 'Google Cloud',
    category: 'Hosting',
    headers: { 'server': /Google Frontend|gws/i, 'via': /google/i },
    details: 'Google Cloud Platform',
  },
  {
    name: 'Heroku',
    category: 'Hosting',
    headers: { 'via': /vegur/i },
    details: 'Cloud application platform',
  },
  {
    name: 'GitHub Pages',
    category: 'Hosting',
    headers: { 'server': /GitHub\.com/i },
    details: 'Static site hosting by GitHub',
  },
  {
    name: 'Firebase',
    category: 'Hosting',
    headers: { 'x-served-by': /firebase/i },
    html: [/firebaseapp\.com/i, /firebase\.js/i, /firebaseio\.com/i],
    scripts: [/firebase/i],
    details: 'Google app development platform',
  },

  // ─── Web Servers ───────────────────────────────────────────────────
  {
    name: 'Nginx',
    category: 'Web Servers',
    headers: { 'server': /nginx/i },
    details: 'High-performance web server',
  },
  {
    name: 'Apache',
    category: 'Web Servers',
    headers: { 'server': /Apache/i },
    details: 'Apache HTTP Server',
  },
  {
    name: 'Microsoft IIS',
    category: 'Web Servers',
    headers: { 'server': /Microsoft-IIS/i },
    details: 'Internet Information Services',
  },
  {
    name: 'LiteSpeed',
    category: 'Web Servers',
    headers: { 'server': /LiteSpeed/i },
    details: 'High-performance web server',
  },
  {
    name: 'Caddy',
    category: 'Web Servers',
    headers: { 'server': /Caddy/i },
    details: 'Automatic HTTPS web server',
  },

  // ─── Programming Languages ────────────────────────────────────────
  {
    name: 'PHP',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /PHP/i },
    html: [/\.php[\?\"\']/i],
    details: 'Server-side scripting language',
  },
  {
    name: 'ASP.NET',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /ASP\.NET/i, 'x-aspnet-version': /.*/ },
    html: [/__VIEWSTATE/i, /\.aspx/i],
    details: 'Microsoft web application framework',
  },
  {
    name: 'Node.js',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /Express/i },
    details: 'JavaScript runtime built on V8',
  },
  {
    name: 'Python',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /(?:Flask|Django|Gunicorn)/i, 'server': /(?:gunicorn|uvicorn|waitress)/i },
    details: 'Server-side programming language',
  },
  {
    name: 'Ruby on Rails',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /Phusion Passenger/i },
    html: [/csrf-token/i, /data-turbo/i, /turbolinks/i],
    details: 'Ruby web application framework',
  },
  {
    name: 'Java',
    category: 'Programming Languages',
    headers: { 'x-powered-by': /(?:Servlet|JSP|Tomcat|Jetty)/i },
    html: [/\.jsp[\?\"\' ]/i, /jsessionid/i],
    details: 'Server-side programming language',
  },

  // ─── Fonts ─────────────────────────────────────────────────────────
  {
    name: 'Google Fonts',
    category: 'Font Scripts',
    links: [/fonts\.googleapis\.com/i],
    html: [/fonts\.googleapis\.com/i, /fonts\.gstatic\.com/i],
    details: 'Web font library by Google',
  },
  {
    name: 'Font Awesome',
    category: 'Font Scripts',
    links: [/font-?awesome/i, /fontawesome/i],
    html: [/fa-[a-z]/i, /fontawesome/i],
    scripts: [/fontawesome/i, /font-awesome/i],
    details: 'Icon toolkit',
  },
  {
    name: 'Adobe Fonts',
    category: 'Font Scripts',
    links: [/use\.typekit\.net/i],
    scripts: [/use\.typekit\.net/i],
    details: 'Font service by Adobe',
  },

  // ─── Security ──────────────────────────────────────────────────────
  {
    name: 'reCAPTCHA',
    category: 'Security',
    scripts: [/google\.com\/recaptcha/i],
    html: [/g-recaptcha/i, /recaptcha/i],
    details: 'Google bot detection service',
  },
  {
    name: 'hCaptcha',
    category: 'Security',
    scripts: [/hcaptcha\.com/i],
    html: [/h-captcha/i],
    details: 'Privacy-focused bot detection',
  },
  {
    name: 'Sucuri',
    category: 'Security',
    headers: { 'x-sucuri-id': /.*/, 'server': /Sucuri/i },
    details: 'Website security platform',
  },

  // ─── Miscellaneous ─────────────────────────────────────────────────
  {
    name: 'Google Maps',
    category: 'Maps',
    scripts: [/maps\.googleapis\.com/i, /maps\.google\.com/i],
    html: [/maps\.googleapis\.com/i],
    details: 'Google Maps JavaScript API',
  },
  {
    name: 'OpenStreetMap',
    category: 'Maps',
    html: [/openstreetmap\.org/i, /leaflet/i],
    scripts: [/leaflet/i],
    details: 'Open-source mapping platform',
  },
  {
    name: 'Stripe',
    category: 'Payment Processors',
    scripts: [/js\.stripe\.com/i],
    html: [/stripe/i],
    details: 'Payment processing platform',
  },
  {
    name: 'PayPal',
    category: 'Payment Processors',
    scripts: [/paypal\.com\/sdk/i, /paypalobjects\.com/i],
    html: [/paypal/i],
    details: 'Online payment system',
  },
  {
    name: 'Razorpay',
    category: 'Payment Processors',
    scripts: [/checkout\.razorpay\.com/i],
    html: [/razorpay/i],
    details: 'Indian payment gateway',
  },
  {
    name: 'YouTube Embed',
    category: 'Video Players',
    html: [/youtube\.com\/embed/i, /youtube-nocookie\.com/i],
    details: 'Video embedding from YouTube',
  },
  {
    name: 'Vimeo Embed',
    category: 'Video Players',
    html: [/player\.vimeo\.com/i],
    scripts: [/player\.vimeo\.com/i],
    details: 'Video embedding from Vimeo',
  },
  {
    name: 'Schema.org',
    category: 'SEO',
    html: [/schema\.org/i, /application\/ld\+json/i],
    details: 'Structured data markup',
  },
  {
    name: 'Open Graph',
    category: 'SEO',
    metas: { 'og:title': /.*/, 'og:description': /.*/, 'og:image': /.*/ },
    details: 'Facebook sharing protocol',
  },
  {
    name: 'Twitter Cards',
    category: 'SEO',
    metas: { 'twitter:card': /.*/, 'twitter:title': /.*/ },
    details: 'Twitter rich link previews',
  },
  {
    name: 'PWA',
    category: 'Miscellaneous',
    links: [/manifest\.json/i, /manifest\.webmanifest/i],
    html: [/serviceWorker\.register/i, /service-worker/i],
    details: 'Progressive Web App capabilities',
  },
  {
    name: 'AMP',
    category: 'Miscellaneous',
    html: [/<html[^>]+amp/i, /cdn\.ampproject\.org/i],
    scripts: [/cdn\.ampproject\.org/i],
    details: 'Accelerated Mobile Pages by Google',
  },
  {
    name: 'Webpack',
    category: 'Build Tools',
    html: [/webpackJsonp/i, /webpack/i],
    scripts: [/webpack/i, /bundle\.js/i],
    details: 'JavaScript module bundler',
  },
  {
    name: 'Vite',
    category: 'Build Tools',
    html: [/@vite/i, /vite\/modulepreload/i],
    scripts: [/@vite/i],
    details: 'Next-generation frontend build tool',
  },
  {
    name: 'Parcel',
    category: 'Build Tools',
    scripts: [/parcel/i],
    details: 'Zero-config web app bundler',
  },
  {
    name: 'GSAP',
    category: 'JavaScript Libraries',
    scripts: [/gsap/i, /greensock/i, /TweenMax/i],
    html: [/gsap/i],
    details: 'GreenSock Animation Platform',
  },
  {
    name: 'Three.js',
    category: 'JavaScript Libraries',
    scripts: [/three[\.\-]?(?:min)?\.js/i],
    details: '3D graphics library',
  },
  {
    name: 'D3.js',
    category: 'JavaScript Libraries',
    scripts: [/d3[\.\-]?(?:min)?\.js/i, /d3js\.org/i],
    details: 'Data visualization library',
  },
  {
    name: 'Axios',
    category: 'JavaScript Libraries',
    scripts: [/axios[\.\-]?(?:min)?\.js/i],
    details: 'Promise-based HTTP client',
  },
  {
    name: 'Socket.io',
    category: 'JavaScript Libraries',
    scripts: [/socket\.io/i],
    details: 'Real-time bidirectional communication',
  },
  {
    name: 'Alpine.js',
    category: 'JavaScript Frameworks',
    scripts: [/alpinejs|alpine[\.\-]?(?:min)?\.js/i],
    html: [/x-data/i, /x-bind/i, /x-on:/i],
    details: 'Lightweight JavaScript framework',
  },
  {
    name: 'HTMX',
    category: 'JavaScript Libraries',
    scripts: [/htmx[\.\-]?(?:min)?\.js/i, /htmx\.org/i],
    html: [/hx-get|hx-post|hx-trigger|hx-swap/i],
    details: 'High-power tools for HTML',
  },
  {
    name: 'Stimulus',
    category: 'JavaScript Frameworks',
    html: [/data-controller/i, /data-action/i, /data-target/i],
    scripts: [/stimulus/i],
    details: 'JavaScript framework for HTML you already have',
  },
  {
    name: 'Turbo',
    category: 'JavaScript Libraries',
    html: [/data-turbo/i, /turbo-frame/i, /turbo-stream/i],
    scripts: [/turbo/i],
    details: 'Hotwire Turbo for fast page navigation',
  },
  {
    name: 'Cloudinary',
    category: 'Image CDN',
    html: [/res\.cloudinary\.com/i, /cloudinary/i],
    scripts: [/cloudinary/i],
    details: 'Cloud-based image and video management',
  },
  {
    name: 'Imgix',
    category: 'Image CDN',
    html: [/\.imgix\.net/i],
    details: 'Image processing and CDN',
  },
  {
    name: 'Lazy Loading',
    category: 'Performance',
    html: [/loading=["']lazy["']/i, /lazyload/i, /data-src=/i],
    details: 'Deferred loading of images and content',
  },
  {
    name: 'Sentry',
    category: 'Error Tracking',
    scripts: [/sentry\.io/i, /browser\.sentry-cdn\.com/i],
    html: [/Sentry\.init/i, /dsn.*sentry/i],
    details: 'Application monitoring and error tracking',
  },
  {
    name: 'Datadog',
    category: 'Monitoring',
    scripts: [/datadoghq\.com/i, /dd-rum/i],
    details: 'Cloud monitoring and analytics',
  },
  {
    name: 'New Relic',
    category: 'Monitoring',
    scripts: [/newrelic/i, /nr-data\.net/i],
    html: [/NREUM/i, /newrelic/i],
    details: 'Application performance monitoring',
  },
];

async function performScan(targetUrl: string): Promise<ITechnology[]> {
  try {
    const page = await fetchPage(targetUrl);
    const detected: ITechnology[] = [];
    const seenTechs = new Set<string>();

    for (const fingerprint of TECH_FINGERPRINTS) {
      let matched = false;
      let confidence = 0;
      let matchCount = 0;

      // Check HTML patterns
      if (fingerprint.html) {
        for (const pattern of fingerprint.html) {
          if (pattern.test(page.html)) {
            matchCount++;
            matched = true;
          }
        }
      }

      // Check script sources
      if (fingerprint.scripts) {
        for (const pattern of fingerprint.scripts) {
          for (const script of page.scripts) {
            if (pattern.test(script)) {
              matchCount++;
              matched = true;
              break;
            }
          }
        }
      }

      // Check HTTP headers
      if (fingerprint.headers) {
        for (const [headerName, pattern] of Object.entries(fingerprint.headers)) {
          const headerValue = page.headers[headerName];
          if (headerValue && pattern.test(headerValue)) {
            matchCount++;
            matched = true;
          }
        }
      }

      // Check meta tags
      if (fingerprint.metas) {
        for (const [metaName, pattern] of Object.entries(fingerprint.metas)) {
          const metaValue = page.metas[metaName];
          if (metaValue && pattern.test(metaValue)) {
            matchCount++;
            matched = true;
          }
        }
      }

      // Check link tags
      if (fingerprint.links) {
        for (const pattern of fingerprint.links) {
          for (const link of page.links) {
            if (pattern.test(link)) {
              matchCount++;
              matched = true;
              break;
            }
          }
        }
      }

      // Check generators
      if (fingerprint.generators) {
        for (const pattern of fingerprint.generators) {
          for (const gen of page.generators) {
            if (pattern.test(gen)) {
              matchCount++;
              matched = true;
              break;
            }
          }
        }
      }

      if (matched && !seenTechs.has(fingerprint.name)) {
        seenTechs.add(fingerprint.name);

        // Calculate confidence based on match count
        confidence = Math.min(100, 50 + matchCount * 25);

        // Try to extract version
        let version: string | null = null;
        if (fingerprint.versionPatterns) {
          for (const vp of fingerprint.versionPatterns) {
            const vMatch = vp.exec(page.html);
            if (vMatch && vMatch[1]) {
              version = vMatch[1];
              break;
            }
          }
        }

        detected.push({
          category: fingerprint.category,
          name: fingerprint.name,
          version: version || undefined,
          confidence,
          details: fingerprint.details || undefined,
          icon_url: getIconUrl(fingerprint.name),
        });
      }
    }

    return await enrichTechnologiesWithCves(detected);
  } catch (error) {
    console.error('Scan error:', error);
    throw error;
  }
}

async function enrichTechnologiesWithCves(technologies: ITechnology[]): Promise<ITechnology[]> {
  if (technologies.length === 0) {
    return technologies;
  }

  const prioritizedTechnologies = [...technologies]
    .sort((left, right) => right.confidence - left.confidence)
    .slice(0, CVE_LOOKUP_LIMIT);

  const prioritizedKeys = new Set(
    prioritizedTechnologies.map(tech => `${tech.name.toLowerCase()}::${tech.version?.toLowerCase() || ''}`)
  );

  return Promise.all(
    technologies.map(async (technology) => {
      const lookupKey = `${technology.name.toLowerCase()}::${technology.version?.toLowerCase() || ''}`;

      if (!prioritizedKeys.has(lookupKey)) {
        return technology;
      }

      const vulnerabilities = await lookupCvesForTechnology(technology);

      if (vulnerabilities.length === 0) {
        return technology;
      }

      return {
        ...technology,
        vulnerabilities,
      };
    })
  );
}

async function lookupCvesForTechnology(technology: ITechnology): Promise<ICVEFinding[]> {
  const cacheKey = `${technology.name.toLowerCase()}::${technology.version?.toLowerCase() || ''}`;
  const cached = CVE_LOOKUP_CACHE.get(cacheKey);

  if (cached) {
    return cached;
  }

  const keyword = [technology.name, technology.version].filter(Boolean).join(' ').trim();

  if (!keyword) {
    return [];
  }

  const endpoint = new URL('https://services.nvd.nist.gov/rest/json/cves/2.0');
  endpoint.searchParams.set('keywordSearch', keyword);
  endpoint.searchParams.set('resultsPerPage', '5');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(endpoint, {
      headers: {
        'User-Agent': '73secweb/1.0',
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    const rawVulnerabilities = Array.isArray(data?.vulnerabilities) ? data.vulnerabilities : [];
    const normalized = rawVulnerabilities
      .map((entry: any) => normalizeCveEntry(entry))
      .filter((entry: ICVEFinding | null): entry is ICVEFinding => Boolean(entry));

    CVE_LOOKUP_CACHE.set(cacheKey, normalized);
    return normalized;
  } catch (error) {
    clearTimeout(timeoutId);
    return [];
  }
}

function normalizeCveEntry(entry: any): ICVEFinding | null {
  const cve = entry?.cve;

  if (!cve?.id) {
    return null;
  }

  const englishDescription = Array.isArray(cve.descriptions)
    ? cve.descriptions.find((description: any) => description?.lang === 'en')?.value || ''
    : '';

  const severityMetric =
    cve.metrics?.cvssMetricV31?.[0] ||
    cve.metrics?.cvssMetricV30?.[0] ||
    cve.metrics?.cvssMetricV2?.[0] ||
    null;

  const score = severityMetric?.cvssData?.baseScore;
  const severity = severityMetric?.baseSeverity || (typeof score === 'number' ? mapScoreToSeverity(score) : 'UNKNOWN');

  const references = Array.isArray(cve.references)
    ? cve.references.map((reference: any) => reference?.url).filter(Boolean)
    : [];

  return {
    id: cve.id,
    summary: englishDescription,
    severity,
    score,
    published: cve.published || '',
    updated: cve.lastModified || '',
    url: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
    references,
  };
}

function mapScoreToSeverity(score: number): string {
  if (score >= 9.0) return 'CRITICAL';
  if (score >= 7.0) return 'HIGH';
  if (score >= 4.0) return 'MEDIUM';
  if (score > 0) return 'LOW';
  return 'UNKNOWN';
}

function getIconUrl(techName: string): string {
  const techKey = techName.toLowerCase().replace(/[\s\.]+/g, '');

  const iconMap: Record<string, string> = {
    'react': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/react.svg',
    'nextjs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/nextdotjs.svg',
    'vuejs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/vuedotjs.svg',
    'nuxtjs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/nuxtdotjs.svg',
    'angular': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/angular.svg',
    'svelte': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/svelte.svg',
    'jquery': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/jquery.svg',
    'gatsby': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/gatsby.svg',
    'astro': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/astro.svg',
    'bootstrap': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/bootstrap.svg',
    'tailwindcss': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/tailwindcss.svg',
    'materialui': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/mui.svg',
    'wordpress': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/wordpress.svg',
    'drupal': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/drupal.svg',
    'joomla': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/joomla.svg',
    'wix': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/wix.svg',
    'squarespace': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/squarespace.svg',
    'ghost': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/ghost.svg',
    'webflow': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/webflow.svg',
    'shopify': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/shopify.svg',
    'woocommerce': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/woo.svg',
    'magento': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/magento.svg',
    'googleanalytics': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googleanalytics.svg',
    'googletagmanager': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googletagmanager.svg',
    'facebookpixel': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/facebook.svg',
    'hotjar': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/hotjar.svg',
    'hubspot': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/hubspot.svg',
    'mailchimp': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/mailchimp.svg',
    'intercom': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/intercom.svg',
    'zendesk': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/zendesk.svg',
    'cloudflare': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/cloudflare.svg',
    'fastly': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/fastly.svg',
    'amazoncloudfront': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/amazonaws.svg',
    'vercel': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/vercel.svg',
    'netlify': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/netlify.svg',
    'aws': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/amazonaws.svg',
    'heroku': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/heroku.svg',
    'githubpages': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/github.svg',
    'firebase': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/firebase.svg',
    'nginx': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/nginx.svg',
    'apache': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/apache.svg',
    'php': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/php.svg',
    'aspnet': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/dotnet.svg',
    'nodejs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/nodedotjs.svg',
    'python': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/python.svg',
    'rubyonrails': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/rubyonrails.svg',
    'java': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/java.svg',
    'googlefonts': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googlefonts.svg',
    'fontawesome': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/fontawesome.svg',
    'recaptcha': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/google.svg',
    'googlemaps': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/googlemaps.svg',
    'stripe': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/stripe.svg',
    'paypal': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/paypal.svg',
    'razorpay': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/razorpay.svg',
    'youtubeembed': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/youtube.svg',
    'vimeoembed': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/vimeo.svg',
    'webpack': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/webpack.svg',
    'vite': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/vite.svg',
    'sentry': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/sentry.svg',
    'threejs': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/threedotjs.svg',
    'd3js': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/d3dotjs.svg',
    'gsap': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/greensock.svg',
    'socketio': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/socketdotio.svg',
    'pwa': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/pwa.svg',
    'amp': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/amp.svg',
    'cloudinary': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/cloudinary.svg',
    'newrelic': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/newrelic.svg',
    'datadog': 'https://cdn.jsdelivr.net/npm/simple-icons@v6/icons/datadog.svg',
  };

  return iconMap[techKey] || 'https://cdn-icons-png.flaticon.com/512/4257/4257483.png';
}