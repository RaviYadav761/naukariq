// Structured data helpers. One builder for "this page is a list of launches"
// so every list page emits the same shape Google reads, instead of five
// slightly different ItemLists.
type Item = { name: string; url: string };

export function listLd({
  name,
  description,
  url,
  items,
  type = 'CollectionPage',
}: {
  name: string;
  description: string;
  url: string;
  items: Item[];
  type?: 'CollectionPage' | 'WebPage';
}) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description,
    url,
    isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListOrder: 'https://schema.org/ItemListOrderDescending',
      itemListElement: items.slice(0, 50).map((it, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: it.name,
        url: it.url,
      })),
    },
  };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
