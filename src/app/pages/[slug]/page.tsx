import { CmsPageView } from '@/features/cms';

export default async function DynamicCmsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CmsPageView slug={slug} />;
}
