import { createFileRoute } from '@tanstack/react-router';
import { CustomerOrders } from '@/features/customer';
import { personalQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/orders')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(personalQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('طلباتي','طلباتي في سوق المنطقة السكنية'),component:CustomerOrders,errorComponent:ErrorView});
