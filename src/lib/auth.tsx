import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
export type AppRole='admin'|'shop_owner'|'customer';
type AuthState={user:User|null;roles:AppRole[];loading:boolean;refreshRoles:()=>Promise<void>};
const AuthContext=createContext<AuthState>({user:null,roles:[],loading:true,refreshRoles:async()=>{}});
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [roles,setRoles]=useState<AppRole[]>([]);const [loading,setLoading]=useState(true);const router=useRouter();const qc=useQueryClient();
 async function loadRoles(uid:string|undefined){if(!uid){setRoles([]);return;}const {data,error}=await supabase.from('user_roles').select('role').eq('user_id',uid);if(error){setRoles([]);return;}setRoles((data??[]).map(r=>r.role));}
 useEffect(()=>{let alive=true;let revision=0;async function sync(){const ticket=++revision;const {data:{user:verified}}=await supabase.auth.getUser();if(!alive||ticket!==revision)return;setUser(verified);await loadRoles(verified?.id);if(alive&&ticket===revision)setLoading(false);}
 const {data:sub}=supabase.auth.onAuthStateChange(event=>{if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event))return;if(event==='SIGNED_OUT'){revision++;setUser(null);setRoles([]);setLoading(false);void router.invalidate();}else{setTimeout(()=>{void sync().then(()=>{void router.invalidate();void qc.invalidateQueries();});},0);}});void sync();return()=>{alive=false;sub.subscription.unsubscribe();};},[router,qc]);
 return <AuthContext.Provider value={{user,roles,loading,refreshRoles:()=>loadRoles(user?.id)}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const ctx=useContext(AuthContext);return {...ctx,isAdmin:ctx.roles.includes('admin'),isShopOwner:ctx.roles.includes('shop_owner')};}
