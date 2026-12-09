import { supabase } from "@/integrations/supabase/client";

export const CURRENCY = "ج.م";

export function formatPrice(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return `${v.toLocaleString("ar-EG", { maximumFractionDigits: 2 })} ${CURRENCY}`;
}

export function effectivePrice(p: { price: number; discount_price: number | null }) {
  return p.discount_price != null && p.discount_price < p.price ? p.discount_price : p.price;
}

export function hasOffer(p: { price: number; discount_price: number | null }) {
  return p.discount_price != null && p.discount_price < p.price;
}

export function discountPercent(p: { price: number; discount_price: number | null }) {
  if (!hasOffer(p) || !p.price) return 0;
  return Math.round(((p.price - (p.discount_price ?? 0)) / p.price) * 100);
}

export const ORDER_STATUS: Record<string, string> = {
  new: "جديد",
  confirmed: "تم التأكيد",
  preparing: "قيد التجهيز",
  ready: "جاهز للاستلام",
  out_for_delivery: "في الطريق",
  delivered: "تم التسليم",
  cancelled: "ملغي",
};

export const SHOP_STATUS: Record<string, string> = {
  pending: "بانتظار الموافقة",
  approved: "مفعّل",
  suspended: "موقوف",
};

export function waLink(phone: string, text?: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "20" + digits.slice(1);
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export async function uploadImage(file: File, userId: string): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("images").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage
    .from("images")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 20);
  if (e2 || !data) throw e2 ?? new Error("upload failed");
  return data.signedUrl;
}

export function errMsg(e: unknown) {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "حدث خطأ غير متوقع";
}
