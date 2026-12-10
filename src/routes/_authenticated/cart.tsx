import { createFileRoute } from '@tanstack/react-router';
import { Cart } from '@/features/customer';
import { personalQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/cart')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(personalQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('سلة المشتريات','سلة المشتريات في سوق ملتقى شباب بشتيل'),component:Cart,errorComponent:ErrorView});
