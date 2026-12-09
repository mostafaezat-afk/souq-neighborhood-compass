import { createFileRoute } from '@tanstack/react-router';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { ShopDetail } from '@/features/public-market';
import { ErrorView,Missing } from '@/components/market-ui';
export const Route=createFileRoute('/shops/$id')({loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('تفاصيل المحل','منتجات المحل ومواعيد العمل والتواصل وتقييمات العملاء'),component:()=><ShopDetail id={Route.useParams().id}/>,errorComponent:ErrorView,notFoundComponent:Missing});
