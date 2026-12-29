import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";

export default function Security() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm();
  const change = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => api.patch("/users/password", { currentPassword, newPassword }),
    onSuccess: ({ data }) => { reset(); toast.success(data.message || "Password changed"); },
    onError: (error) => toast.error(getApiError(error)),
  });
  return <main className="store-container customer-page">
    <Link className="text-button" to="/account">Back to account</Link>
    <span className="eyebrow">Your account</span><h1>Account security</h1>
    <section className="address-book"><h2>Change password</h2>
      <form className="address-form" onSubmit={handleSubmit((values) => change.mutate(values))}>
        <label>Current password<input type="password" autoComplete="current-password" {...register("currentPassword", { required: "Enter your current password" })} /></label>
        {errors.currentPassword && <small role="alert">{errors.currentPassword.message}</small>}
        <label>New password<input type="password" autoComplete="new-password" {...register("newPassword", { required: "Enter a new password", validate: (value) => { const bytes = new TextEncoder().encode(value).length; return (bytes >= 8 && bytes <= 72) || "Use 8 to 72 bytes."; } })} /></label>
        {errors.newPassword && <small role="alert">{errors.newPassword.message}</small>}
        <label>Confirm new password<input type="password" autoComplete="new-password" {...register("confirmPassword", { required: "Confirm your password", validate: (value, values) => value === values.newPassword || "Passwords do not match." })} /></label>
        {errors.confirmPassword && <small role="alert">{errors.confirmPassword.message}</small>}
        <button className="button button-primary" disabled={change.isPending}>{change.isPending ? "Changing…" : "Change password"}</button>
      </form>
    </section>
  </main>;
}
