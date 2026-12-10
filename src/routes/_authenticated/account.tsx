import { createFileRoute } from '@tanstack/react-router';
import { Account } from '@/features/customer';
import { personalQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/account')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(personalQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('حسابي','حسابي في سوق ملتقى شباب بشتيل'),component:Account,errorComponent:ErrorView});
