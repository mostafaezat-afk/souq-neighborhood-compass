import { createFileRoute } from '@tanstack/react-router';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { Browse,validateFilters } from '@/features/public-market';
import { ErrorView,Missing } from '@/components/market-ui';
export const Route=createFileRoute('/shops')({validateSearch:validateFilters,loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('المحلات','تصفح محلات المنطقة حسب القسم والشارع والتقييم'),component:()=><Browse kind="shops" filters={Route.useSearch()}/>,errorComponent:ErrorView,notFoundComponent:Missing});
