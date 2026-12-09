import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export const zonesQuery = queryOptions({
  queryKey: ["zones"],
  queryFn: async () => {
    const { data, error } = await supabase.from("zones").select("*").order("sort_order").order("name");
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export const PRODUCT_SELECT =
  "*, shops!inner(id,name,status,category_id,zone_id,rating_avg,rating_count,whatsapp,phone)";
