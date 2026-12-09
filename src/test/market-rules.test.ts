import {describe,it,expect} from 'vitest';
import {nextStatuses,validProduct} from '@/lib/order-rules';
describe('Marketplace workflow rules',()=>{
 it('delivery orders move to dispatch rather than pickup readiness',()=>{expect(nextStatuses('preparing','delivery')).toEqual(['out_for_delivery','cancelled']);});
 it('pickup orders become ready for collection',()=>{expect(nextStatuses('preparing','pickup')).toEqual(['ready','cancelled']);});
 it('completed and cancelled orders cannot reopen',()=>{expect(nextStatuses('delivered','delivery')).toEqual([]);expect(nextStatuses('cancelled','pickup')).toEqual([]);});
 it('discounts must be below the original price',()=>{expect(validProduct(100,80,5)).toBe(true);expect(validProduct(100,120,5)).toBe(false);});
 it('stock is a nonnegative whole number',()=>{expect(validProduct(100,null,0)).toBe(true);expect(validProduct(100,null,-1)).toBe(false);expect(validProduct(100,null,1.5)).toBe(false);});
});
