import CatalogView from '@/components/CatalogView';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; sort?: string }>;
}) {
  const params = await searchParams;
  return <CatalogView mode="retail" searchParams={params} />;
}
