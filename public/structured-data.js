// This script adds structured data to the page for better SEO
document.addEventListener('DOMContentLoaded', function() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Canada Tax Calculator 2023–2026",
    "description": "Estimate Canadian income tax for 2023–2026. The 2026 estimate uses published annual rules and may change as return details are finalized.",
    "url": "https://hj799web.github.io/Tax-calculator-website/",
    "applicationCategory": "FinanceApplication",
    "operatingSystem": "Web",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "CAD"
    },
    "featureList": [
      "Income tax calculation for Canada",
      "Federal and provincial tax breakdown",
      "Government spending visualization",
      "Income-year tax rates and brackets for 2023–2026"
    ],
    "author": {
      "@type": "Organization",
      "name": "Fiscal Insights"
    },
    "keywords": "Canada tax calculator, income tax 2023–2026, 2026 income, 2027 tax filing, Canadian government spending"
  };

  // Create the script element and append to head
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.text = JSON.stringify(structuredData);
  document.head.appendChild(script);
});
