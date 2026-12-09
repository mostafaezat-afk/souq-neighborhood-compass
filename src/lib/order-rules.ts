import type { Database } from '@/integrations/supabase/types';
export type OrderStatus=Database['public']['Enums']['order_status'];
export function nextStatuses(status:OrderStatus,fulfillment:'delivery'|'pickup'):OrderStatus[]{
 if(status==='new')return ['confirmed','cancelled'];
 if(status==='confirmed')return ['preparing','cancelled'];
 if(status==='preparing')return [fulfillment==='delivery'?'out_for_delivery':'ready','cancelled'];
 if(status==='ready'&&fulfillment==='pickup')return ['delivered','cancelled'];
 if(status==='out_for_delivery'&&fulfillment==='delivery')return ['delivered'];
 return [];
}
export function validProduct(price:number,discount:number|null,stock:number){return Number.isFinite(price)&&price>=0&&(discount===null||(Number.isFinite(discount)&&discount>=0&&discount<price))&&Number.isInteger(stock)&&stock>=0;}
