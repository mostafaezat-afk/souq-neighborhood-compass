import { createFileRoute } from '@tanstack/react-router';
import { Owner } from '@/features/owner';
import { ownerQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/owner')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(ownerQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('إدارة محلي','إدارة محلي في سوق ملتقى شباب بشتيل'),component:Owner,errorComponent:ErrorView});
