import { Helmet } from 'react-helmet-async';

const DEFAULT_KEYWORDS = [
  'Renewable energy solutions India',
  'Renewable energy company',
  'clean energy solutions',
  'Renewable energy solutions',
  'Renewable power solutions India',
  'Industrial solar energy',
  'Solar power for industries',
  'Group captive solar power',
  'Group captive renewable energy',
  'Open access renewable energy',
  'Open access solar power',
  'Renewable energy for MSMEs',
  'Reduce industrial electricity costs',
  'Sun Sutra Group',
  'Aryan Dhangar',
  'Aryan Dhangar CEO Sun Sutra',
  'Rohit Bej',
  'Rohit Bej CTO Sun Sutra',
].join(', ');

export default function SEO({
  title,
  description,
  keywords,
  url,
  type = 'website',
  image = 'https://sunsutragroup.com/og-image.png',
  noindex = false,
}) {
  const siteTitle = title ? `${title} | Sun Sutra` : 'Renewable Energy Solutions India | Sun Sutra';
  const metaDescription =
    description ||
    'Sun Sutra is a leading renewable energy company in India led by CEO Aryan Dhangar and CTO Rohit Bej, offering industrial solar energy, group captive solar power, and open access solar for MSMEs.';
  const metaKeywords = keywords || DEFAULT_KEYWORDS;
  const canonicalUrl = url ? `https://sunsutragroup.com${url}` : 'https://sunsutragroup.com/';
  const isAboutPage = url === '/about';

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': isAboutPage ? 'AboutPage' : 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: siteTitle,
    description: metaDescription,
    isPartOf: {
      '@id': 'https://sunsutragroup.com/#website',
    },
    about: {
      '@id': 'https://sunsutragroup.com/#organization',
    },
    ...(isAboutPage
      ? {
          mainEntity: {
            '@id': 'https://sunsutragroup.com/#organization',
          },
          mentions: [
            { '@id': 'https://sunsutragroup.com/#aryan-dhangar' },
            { '@id': 'https://sunsutragroup.com/#rohit-bej' },
          ],
        }
      : {}),
  };

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{siteTitle}</title>
      <meta name="title" content={siteTitle} />
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      <meta name="author" content="Aryan Dhangar (CEO), Rohit Bej (CTO) - Sun Sutra" />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Sun Sutra" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={siteTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={image} />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={siteTitle} />
      <meta property="twitter:description" content={metaDescription} />
      <meta property="twitter:image" content={image} />

      {/* Page-level Structured Data linking to canonical entities in index.html */}
      {!noindex && (
        <script type="application/ld+json">
          {JSON.stringify(pageSchema)}
        </script>
      )}
    </Helmet>
  );
}
