import { createFileRoute } from '@tanstack/react-router';
import { Admin } from '@/features/admin';
import { adminQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/admin')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(adminQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('إدارة السوق','إدارة السوق في سوق ملتقى شباب بشتيل'),component:Admin,errorComponent:ErrorView});
