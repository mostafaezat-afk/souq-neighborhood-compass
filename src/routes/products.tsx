import { createFileRoute } from '@tanstack/react-router';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { Browse,validateFilters } from '@/features/public-market';
import { ErrorView,Missing } from '@/components/market-ui';
export const Route=createFileRoute('/products')({validateSearch:validateFilters,loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('المنتجات','ابحث عن منتجات محلات المنطقة وقارن الأسعار والعروض'),component:()=><Browse kind="products" filters={Route.useSearch()}/>,errorComponent:ErrorView,notFoundComponent:Missing});
