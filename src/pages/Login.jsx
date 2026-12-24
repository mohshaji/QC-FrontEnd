import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { Button, Field, IconButton, Input, Notice } from "../components/ui.jsx";
import { post } from "../lib/api.js";
import { useTitle } from "../lib/hooks.js";
import { homeFor, useSession } from "../lib/session.jsx";

export default function Login() {
  const { user, login } = useSession();
  const location = useLocation();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useTitle(mode === "signin" ? "Sign in" : "Reset password");

  if (user) return <Navigate to={location.state?.from || homeFor(user)} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signin") await login(email, password);
      else setMessage((await post("/auth/password-reset-requests", { email })).message);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const switchMode = () => {
    setMode(mode === "signin" ? "reset" : "signin");
    setError("");
    setMessage("");
  };

  return (
    <div className="safe-area grid h-dvh md:grid-cols-2">
      <div className="hidden flex-col items-center justify-center gap-6 bg-primary bg-[url(/images/gradient.svg)] bg-cover bg-center p-8 text-on-primary md:flex">
        <img src="/images/icon.svg" alt="" className="h-40" />
        <p className="font-display text-5xl font-black">eQMS</p>
        <p className="text-center text-sm">Warehouse and factory-line quality inspections</p>
      </div>
      <main className="overflow-y-auto overscroll-contain">
        <div className="flex min-h-full items-center justify-center p-6">
          <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4">
            <img src="/images/eqms.svg" alt="eQMS" className="mx-auto h-12" />
            <h1 className="text-center text-xl font-bold">{mode === "signin" ? "Sign in" : "Reset your password"}</h1>
            {error && <Notice tone="error">{error}</Notice>}
            {message && <Notice>{message}</Notice>}
            <Field label="Email">
              <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            {mode === "signin" && (
              <div className="relative">
                <Field label="Password">
                  <Input type={visible ? "text" : "password"} autoComplete="current-password" required className="pr-14" value={password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                <IconButton className="absolute right-2 bottom-2" icon={visible ? "eye-hidden" : "eye-open"} label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)} />
              </div>
            )}
            <Button type="submit" busy={busy}>{mode === "signin" ? "Sign in" : "Request reset"}</Button>
            <Button variant="plain" onClick={switchMode}>{mode === "signin" ? "Forgot password?" : "Back to sign in"}</Button>
          </form>
        </div>
      </main>
    </div>
  );
}
