import CatalogView from '@/components/CatalogView';

export default async function WholesalePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; sort?: string }>;
}) {
  const params = await searchParams;
  return <CatalogView mode="wholesale" searchParams={params} />;
}
