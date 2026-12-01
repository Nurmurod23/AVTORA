import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  ogImage?: string;
  structuredData?: Record<string, unknown>;
}

function setMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({ title, description, ogImage, structuredData }: SeoHeadProps) {
  useEffect(() => {
    document.title = title;
    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', window.location.href);

    if (ogImage) {
      const absolute = ogImage.startsWith('http')
        ? ogImage
        : `${window.location.origin}${ogImage}`;
      setMetaTag('meta[property="og:image"]', 'property', 'og:image', absolute);
    }

    const scriptId = 'avtora-dynamic-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (structuredData) {
      const script = existingScript || document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, ogImage, structuredData]);

  return null;
}
