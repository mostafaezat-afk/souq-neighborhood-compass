import { createFileRoute } from '@tanstack/react-router';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { ProductDetail } from '@/features/public-market';
import { ErrorView,Missing } from '@/components/market-ui';
export const Route=createFileRoute('/products/$id')({loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('تفاصيل المنتج','تفاصيل المنتج وسعره وتوفره في محلات المنطقة'),component:()=><ProductDetail id={Route.useParams().id}/>,errorComponent:ErrorView,notFoundComponent:Missing});
