import { createFileRoute } from '@tanstack/react-router';
import { ResetPassword } from '@/features/auth-pages';
import { pageHead } from '@/lib/app-queries';
export const Route=createFileRoute('/reset-password')({head:()=>pageHead('استعادة كلمة المرور','تعيين كلمة مرور جديدة لحسابك'),component:ResetPassword});
