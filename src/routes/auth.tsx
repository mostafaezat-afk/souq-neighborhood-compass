import { createFileRoute } from '@tanstack/react-router';
import { AuthPage } from '@/features/auth-pages';
import { pageHead } from '@/lib/app-queries';
export const Route=createFileRoute('/auth')({head:()=>pageHead('تسجيل الدخول','سجّل دخولك أو أنشئ حساب عميل أو صاحب محل'),component:AuthPage});
