import ProductView from '@/components/ProductView';

export default async function WholesaleProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductView id={id} mode="wholesale" />;
}
