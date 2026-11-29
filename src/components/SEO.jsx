import React from 'react';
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
  const metaDescription = description || 'Sun Sutra is a leading renewable energy company in India offering clean energy solutions, industrial solar energy, group captive solar power, and open access solar for MSMEs.';
  const metaKeywords = keywords || DEFAULT_KEYWORDS;
  const canonicalUrl = url ? `https://sunsutragroup.com${url}` : 'https://sunsutragroup.com/';

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://sunsutragroup.com/#organization",
    "name": "Sun Sutra",
    "alternateName": ["Sun Sutra Group", "Sun Sutra Energy"],
    "url": "https://sunsutragroup.com/",
    "logo": {
      "@type": "ImageObject",
      "url": "https://sunsutragroup.com/logo.png"
    },
    "image": "https://sunsutragroup.com/og-image.png",
    "email": "aryan@sunsutragroup.com",
    "telephone": "+91-9236157211",
    "sameAs": [
      "https://www.linkedin.com/company/sun-sutra/"
    ],
    "founder": {
      "@type": "Person",
      "name": "Aryan Dhangar",
      "email": "aryan@sunsutragroup.com"
    },
    "areaServed": {
      "@type": "Country",
      "name": "India"
    },
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Mumbai",
      "addressRegion": "Maharashtra",
      "addressCountry": "IN"
    },
    "description": "Renewable energy company in India providing industrial solar energy, group captive solar power, open access renewable energy, and clean energy solutions for MSMEs and industries.",
    "knowsAbout": [
      "Renewable energy solutions India",
      "Industrial solar energy",
      "Group captive solar power",
      "Open access renewable energy",
      "Renewable energy for MSMEs",
      "Clean energy solutions"
    ]
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": "https://sunsutragroup.com/#website",
    "name": "Sun Sutra",
    "alternateName": "Sun Sutra Group",
    "url": "https://sunsutragroup.com/",
    "publisher": {
      "@id": "https://sunsutragroup.com/#organization"
    }
  };

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{siteTitle}</title>
      <meta name="title" content={siteTitle} />
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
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

      {/* Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(organizationSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(websiteSchema)}
      </script>
    </Helmet>
  );
}
