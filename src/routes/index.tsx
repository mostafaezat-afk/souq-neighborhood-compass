import { createFileRoute } from '@tanstack/react-router';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { Home } from '@/features/public-market';
import { ErrorView,Missing } from '@/components/market-ui';
export const Route=createFileRoute('/')({loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('الرئيسية','محلات ومنتجات ملتقى شباب بشتيل بالقرب منك'),component:()=><Home/>,errorComponent:ErrorView,notFoundComponent:Missing});
