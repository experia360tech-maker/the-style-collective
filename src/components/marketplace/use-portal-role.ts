import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getApiAuthSession } from "@/lib/api-auth";

export function usePortalRole(role: "admin" | "vendor" | "customer") {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [userId, setUserId] = useState("");
  useEffect(() => {
    let active = true;
    void (async () => {
      const apiSession = getApiAuthSession();
      const apiRoleMatches = role === "customer"
        ? apiSession?.user.role === "customer"
        : role === "admin"
          ? apiSession?.user.role === "super_admin" || apiSession?.user.role === "admin"
          : apiSession?.user.role === "vendor";
      if (apiSession && apiRoleMatches) {
        setUserId(String(apiSession.user.id));
        setAllowed(true);
        setReady(true);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        window.location.assign(
          role === "admin" ? "/admin/login" : role === "vendor" ? "/vendor/login" : "/auth",
        );
        return;
      }
      setUserId(user.id);
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", role)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        if (role === "vendor") window.location.assign("/vendor/register");
        else window.location.assign(role === "admin" ? "/admin/login" : "/");
      } else if (role === "vendor") {
        const { data: vendor } = await supabase
          .from("vendors")
          .select("status")
          .eq("user_id", user.id)
          .maybeSingle();
        if (vendor?.status === "approved") setAllowed(true);
        else window.location.assign("/vendor/register");
      } else setAllowed(true);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [role]);
  return { ready, allowed, userId };
}
