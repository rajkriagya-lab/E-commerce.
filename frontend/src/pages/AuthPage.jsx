import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").optional(),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters"),
});
export default function AuthPage({ mode = "login" }) {
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isRegister = mode === "register";
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(
      isRegister
        ? schema.extend({ name: z.string().trim().min(2, "Enter your name") })
        : schema.omit({ name: true }),
    ),
  });
  const submit = async (values) => {
    setBusy(true);
    try {
      const { data } = await api.post(
        `/auth/${isRegister ? "register" : "login"}`,
        values,
      );
      if (data.token) localStorage.setItem("nexa-token", data.token);
      if (data.user) client.setQueryData(["session"], data.user);
      toast.success(
        data.message || (isRegister ? "Account created" : "Signed in"),
      );
      navigate(params.get("next") || "/account");
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="store-container auth-page">
      <section className="auth-panel">
        <span className="eyebrow">Welcome to Nexa</span>
        <h1>{isRegister ? "Create your account" : "Good to see you again"}</h1>
        <p>
          {isRegister
            ? "Join the marketplace and discover thoughtful finds from across Nepal."
            : "Sign in to continue to your Nexa Market account."}
        </p>
        <form onSubmit={handleSubmit(submit)} noValidate>
          {isRegister && (
            <label>
              Full name
              <input {...register("name")} autoComplete="name" />
              {errors.name && <small>{errors.name.message}</small>}
            </label>
          )}
          <label>
            Email address
            <input {...register("email")} type="email" autoComplete="email" />
            {errors.email && <small>{errors.email.message}</small>}
          </label>
          <label>
            Password
            <input
              {...register("password")}
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
            />
            {errors.password && <small>{errors.password.message}</small>}
          </label>
          <button
            disabled={busy}
            className="button button-primary"
            type="submit"
          >
            {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </button>
        </form>
        <div className="auth-switch">
          {isRegister ? "Already have an account?" : "New to Nexa?"}{" "}
          <Link to={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </div>
        {!isRegister && <p className="auth-switch"><Link to="/forgot-password">Forgot your password?</Link></p>}
      </section>
    </main>
  );
}
