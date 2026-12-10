import { createFileRoute } from '@tanstack/react-router';
import { Favorites } from '@/features/customer';
import { personalQuery,catalogQuery,pageHead } from '@/lib/app-queries';
import { ErrorView } from '@/components/market-ui';
export const Route=createFileRoute('/_authenticated/favorites')({loader:async({context})=>{await Promise.all([context.queryClient.ensureQueryData(personalQuery),context.queryClient.ensureQueryData(catalogQuery)]);},head:()=>pageHead('المفضلة','المفضلة في سوق ملتقى شباب بشتيل'),component:Favorites,errorComponent:ErrorView});
