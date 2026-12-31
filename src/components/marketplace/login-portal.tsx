import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Eye, EyeOff, ShieldCheck, Store, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Notice } from "@/components/marketplace/portal-ui";
import { apiRequest } from "@/lib/api-client";
import { setApiAuthSession, type ApiAuthSession } from "@/lib/api-auth";
import { BrandLogo } from "@/components/marketplace/brand-logo";

type PortalRole = "customer" | "admin" | "vendor";
type Mode = "login" | "register" | "reset" | "update";

const content: Record<
  PortalRole,
  {
    title: string;
    subtitle: string;
    prompt: string;
    image: string;
    modeTitle: string;
    destination: string;
  }
> = {
  customer: {
    title: "Discover\nYour Style",
    subtitle: "Trendy styles, curated brands and timeless fashion.",
    prompt: "Sign in to continue shopping",
    image:
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90",
    modeTitle: "Customer Sign In",
    destination: "/account",
  },
  admin: {
    title: "The Collective,\nIn Good Hands",
    subtitle: "Manage products, orders, vendors and marketplace performance.",
    prompt: "Access the platform administration",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=90",
    modeTitle: "Admin Login",
    destination: "/admin",
  },
  vendor: {
    title: "Build Your\nOwn Label",
    subtitle: "Grow your brand with the Saraworld community.",
    prompt: "Sell your products on Saraworld",
    image:
      "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=1200&q=90",
    modeTitle: "Vendor Login",
    destination: "/vendor",
  },
};

const roleIcon = { customer: UserRound, admin: ShieldCheck, vendor: Store };
const rolePath = { customer: "/auth", admin: "/admin", vendor: "/vendor" } as const;

export function LoginPortal({ role }: { role: PortalRole }) {
  const info = content[role];
  const Icon = roleIcon[role];
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function postLoginDestination() {
    if (role !== "customer") return info.destination;
    const requested = new URLSearchParams(window.location.search).get("redirect");
    return requested?.startsWith("/") && !requested.startsWith("//") ? requested : info.destination;
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("mode") === "update") setMode("update");
  }, []);

  function changeMode(next: Mode) {
    setMode(next);
    setError("");
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "update") {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        await supabase.auth.signOut();
        setPassword("");
        setMode("login");
        setMessage("Password updated. Sign in with your new password.");
        window.history.replaceState({}, "", rolePath[role]);
        return;
      }
      if (mode === "reset") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${rolePath[role]}?mode=update`,
        });
        if (resetError) throw resetError;
        setMessage("If an account uses that email, a password reset link is on its way.");
        return;
      }
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (signUpError) throw signUpError;
        if (data.session) window.location.assign(postLoginDestination());
        else setMessage("Check your inbox to verify your email, then sign in.");
        return;
      }

      if (role === "customer" || role === "admin" || role === "vendor") {
        const session = await apiRequest<ApiAuthSession>("/api/v1/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            panel: role === "admin" ? "admin" : role === "vendor" ? "vendor" : "website",
          }),
        });
        const allowedRole =
          role === "admin"
            ? session.user.role === "super_admin" || session.user.role === "admin"
            : role === "vendor"
              ? session.user.role === "vendor"
              : session.user.role === "customer";
        if (!allowedRole) {
          throw new Error(`This account does not have ${role} access.`);
        }
        setApiAuthSession(session);
        window.location.assign(postLoginDestination());
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
      if (role !== "customer") {
        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .eq("role", role)
          .maybeSingle();
        if (roleError) throw roleError;
        if (!roleData) {
          if (role === "vendor") {
            const { data: vendor } = await supabase
              .from("vendors")
              .select("status")
              .eq("user_id", data.user.id)
              .maybeSingle();
            if (vendor) {
              window.location.assign("/vendor/register");
              return;
            }
          }
          await supabase.auth.signOut();
          throw new Error(`This account does not have ${role} access.`);
        }
        if (role === "vendor") {
          const { data: vendor, error: vendorError } = await supabase
            .from("vendors")
            .select("status")
            .eq("user_id", data.user.id)
            .maybeSingle();
          if (vendorError) throw vendorError;
          if (vendor?.status !== "approved") {
            window.location.assign("/vendor/register");
            return;
          }
        }
      }
      window.location.assign(postLoginDestination());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "register"
      ? "Create your account"
      : mode === "reset"
        ? "Reset password"
        : mode === "update"
          ? "Choose a new password"
          : role === "customer"
            ? "Welcome Back"
            : info.modeTitle;

  return (
    <main className="min-h-screen bg-[#faf9f6] p-3 text-[#071b3b] sm:p-6">
      <section className="mx-auto grid min-h-[min(760px,calc(100vh-24px))] max-w-6xl overflow-hidden rounded-3xl border border-[#e9e6df] bg-white shadow-xl shadow-[#0a2d58]/10 lg:grid-cols-2">
        <div
          className="login-visual relative min-h-52 overflow-hidden lg:min-h-[650px]"
          style={{ backgroundImage: `url("${info.image}")` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-[#061d3b]/90 via-[#061d3b]/20 to-[#061d3b]/35 lg:bg-gradient-to-b lg:from-[#061d3b]/55 lg:via-transparent lg:to-[#061d3b]/85" />
          <BrandLogo light className="absolute left-5 top-5 z-10 sm:left-8 sm:top-7" />
          <div className="absolute bottom-5 left-5 z-10 max-w-sm text-white sm:bottom-8 sm:left-8 lg:bottom-12 lg:left-10">
            <p className="whitespace-pre-line font-serif text-3xl font-semibold leading-[1.04] italic sm:text-4xl lg:text-5xl">
              {info.title}
            </p>
            <p className="mt-3 max-w-xs text-xs leading-5 text-white/85 sm:text-sm">
              {info.subtitle}
            </p>
            {role !== "customer" && (
              <div className="mt-5 hidden space-y-3 text-xs font-medium text-white/95 sm:block">
                <p>◇ &nbsp;Manage your products</p>
                <p>↗ &nbsp;Track orders and returns</p>
                <p>◷ &nbsp;See marketplace activity</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center px-5 py-7 sm:px-9 lg:px-12">
          <div className="w-full max-w-sm">
            <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-[#e9e6df] bg-[#f4f0e8] text-[#9b7441]">
              <Icon className="size-5" />
            </div>
            <h1 className="mt-3 text-center text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1 text-center text-xs text-slate-500">
              {mode === "login"
                ? info.prompt
                : mode === "register"
                  ? "Join the Saraworld community."
                  : mode === "reset"
                    ? "We’ll email a secure reset link."
                    : "Set a new password for your account."}
            </p>
            <form onSubmit={submit} className="mt-6 space-y-3.5">
              {mode === "register" && (
                <label className="block text-[11px] font-semibold">
                  Full name <span className="text-rose-600">*</span>
                  <input
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    className="login-field mt-1.5"
                  />
                </label>
              )}
              <label className="block text-[11px] font-semibold">
                Email Address <span className="text-rose-600">*</span>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder={
                    role === "admin"
                      ? "Enter admin email"
                      : role === "vendor"
                        ? "Enter vendor email"
                        : "Enter your email"
                  }
                  className="login-field mt-1.5"
                />
              </label>
              {mode !== "reset" && (
                <label className="block text-[11px] font-semibold">
                  Password <span className="text-rose-600">*</span>
                  <span className="relative mt-1.5 block">
                    <input
                      required
                      minLength={8}
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      placeholder={
                        mode === "update" ? "Enter a new password" : "Enter your password"
                      }
                      className="login-field pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </span>
                </label>
              )}
              {error && <Notice tone="error">{error}</Notice>}
              {message && <Notice tone="success">{message}</Notice>}
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => changeMode("reset")}
                  className="text-[10px] font-semibold text-[#082b5d] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
              <button
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#082b5d] px-4 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#124a91] disabled:opacity-50"
              >
                {role === "admin" && <ShieldCheck className="size-4" />}
                {role === "vendor" && <Store className="size-4" />}
                {busy
                  ? "Please wait…"
                  : mode === "register"
                    ? "Create Account"
                    : mode === "reset"
                      ? "Send Reset Link"
                      : mode === "update"
                        ? "Update Password"
                        : "Sign In"}
              </button>
            </form>
            {role === "customer" ? (
              <p className="mt-5 text-center text-[11px] text-slate-600">
                Don’t have an account?{" "}
                <button
                  onClick={() => changeMode(mode === "register" ? "login" : "register")}
                  className="font-semibold text-[#082b5d] underline underline-offset-2"
                >
                  {mode === "register" ? "Sign in" : "Create Account"}
                </button>
              </p>
            ) : role === "vendor" ? (
              <p className="mt-5 text-center text-[11px] text-slate-600">
                New Vendor?{" "}
                <Link
                  to="/vendor/register"
                  className="font-semibold text-[#082b5d] underline underline-offset-2"
                >
                  Register as Vendor
                </Link>
              </p>
            ) : null}
            <div className="mt-5 border-t border-slate-100 pt-3 text-center">
              <Link to="/" className="text-[10px] text-slate-500 hover:text-[#082b5d]">
                ← Back to the storefront
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
