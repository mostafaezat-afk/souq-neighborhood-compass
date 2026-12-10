import { createFileRoute } from '@tanstack/react-router';
import { CartPage } from '@/features/customer';
import { catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/cart')({loader:({context})=>context.queryClient.ensureQueryData(catalogQuery),head:()=>pageHead('سلة المشتريات','سلة المشتريات في سوق ملتقى شباب بشتيل'),component:CartPage,errorComponent:ErrorView});
