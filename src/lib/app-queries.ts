import { queryOptions } from '@tanstack/react-query';
import { getCatalog } from './catalog.functions';
import { supabase } from '@/integrations/supabase/client';
export const catalogQuery = queryOptions({queryKey:['catalog'], queryFn:()=>getCatalog(), staleTime:15_000, refetchInterval:30_000});
export type Catalog = Awaited<ReturnType<typeof getCatalog>>;
export type Shop = Catalog['shops'][number];
export type Product = Catalog['products'][number];
export const personalQuery = queryOptions({queryKey:['personal'],queryFn:async()=>{
  const { data:{user},error } = await supabase.auth.getUser();
  if(error || !user) throw new Error('يجب تسجيل الدخول');
  const [favorites,cart,orders,profile,reviews] = await Promise.all([
    supabase.from('favorites').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1000),
    supabase.from('cart_items').select('*,products(*,shops(id,name,status,delivery_available,pickup_available))').eq('user_id',user.id).order('created_at').limit(500),
    supabase.from('orders').select('*,shops(name),order_items(*)').eq('customer_id',user.id).order('created_at',{ascending:false}).limit(200),
    supabase.from('profiles').select('*').eq('id',user.id).single(),
    supabase.from('reviews').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(200)
  ]);
  for(const r of [favorites,cart,orders,profile,reviews]) if(r.error) throw r.error;
  return {favorites:favorites.data??[],cart:cart.data??[],orders:orders.data??[],profile:profile.data,reviews:reviews.data??[]};
},staleTime:0,refetchInterval:20_000});
export const ownerQuery = queryOptions({queryKey:['owner'],queryFn:async()=>{
  const {data:{user}}=await supabase.auth.getUser(); if(!user) throw new Error('يجب تسجيل الدخول');
  const {data:shop,error}=await supabase.from('shops').select('*').eq('owner_id',user.id).maybeSingle(); if(error) throw error;
  if(!shop) return {shop:null,products:[],orders:[]};
  const [products,orders]=await Promise.all([supabase.from('products').select('*').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(1000),supabase.from('orders').select('*,order_items(*)').eq('shop_id',shop.id).order('created_at',{ascending:false}).limit(200)]);
  if(products.error) throw products.error; if(orders.error) throw orders.error;
  return {shop,products:products.data??[],orders:orders.data??[]};
},staleTime:0,refetchInterval:20_000});
export const adminQuery=queryOptions({queryKey:['admin'],queryFn:async()=>{
  const {data:{user}}=await supabase.auth.getUser(); if(!user) throw new Error('يجب تسجيل الدخول');
  const {data:allowed,error:roleError}=await supabase.rpc('has_role',{_user_id:user.id,_role:'admin'}); if(roleError || !allowed) throw new Error('هذه الصفحة للمسؤول فقط');
  const [shops,products,orders,profiles,roles,statsShops,statsProducts,statsOrders,statsUsers,pending] = await Promise.all([
    supabase.from('shops').select('*').order('created_at',{ascending:false}).limit(500),
    supabase.from('products').select('*,shops(name)').order('created_at',{ascending:false}).limit(1000),
    supabase.from('orders').select('*,shops(name),order_items(*)').order('created_at',{ascending:false}).limit(500),
    supabase.from('profiles').select('*').order('created_at',{ascending:false}).limit(500),
    supabase.from('user_roles').select('*').order('id').limit(1500),
    supabase.from('shops').select('id',{count:'exact',head:true}),supabase.from('products').select('id',{count:'exact',head:true}),supabase.from('orders').select('id',{count:'exact',head:true}),supabase.from('profiles').select('id',{count:'exact',head:true}),supabase.from('shops').select('id',{count:'exact',head:true}).eq('status','pending')
  ]);
  for(const r of [shops,products,orders,profiles,roles,statsShops,statsProducts,statsOrders,statsUsers,pending]) if(r.error) throw r.error;
  return {shops:shops.data??[],products:products.data??[],orders:orders.data??[],profiles:profiles.data??[],roles:roles.data??[],stats:{shops:statsShops.count??0,products:statsProducts.count??0,orders:statsOrders.count??0,users:statsUsers.count??0,pending:pending.count??0}};
},staleTime:0,refetchInterval:20_000});
export function pageHead(title:string,description:string){return {meta:[{title:`${title} | سوق ملتقى شباب بشتيل`},{name:'description',content:description},{property:'og:title',content:`${title} | سوق ملتقى شباب بشتيل`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
