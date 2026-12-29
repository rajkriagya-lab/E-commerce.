import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { LoadingState } from "../components/common/States";

export default function SellerRegisterPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const session = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await api.get("/auth/me")).data.user,
    retry: false,
  });
  const { register, handleSubmit } = useForm();
  const application = useMutation({
    mutationFn: (values) => api.post("/sellers/register", values),
    onSuccess: async ({ data }) => {
      await client.invalidateQueries({ queryKey: ["session"] });
      toast.success(data.message);
      navigate("/account");
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  if (session.isPending)
    return (
      <main className="store-container customer-page">
        <LoadingState label="Checking your account" />
      </main>
    );
  if (session.isError)
    return (
      <main className="store-container customer-page">
        <div className="account-signin">
          <span className="eyebrow">Sell with Nexa</span>
          <h1>Sign in to apply</h1>
          <p>Seller applications are linked to a customer account.</p>
          <Link
            className="button button-primary"
            to="/login?next=%2Fseller%2Fregister"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  return (
    <main className="store-container customer-page">
      <section className="auth-panel">
        <span className="eyebrow">Sell with Nexa</span>
        <h1>Open your store</h1>
        <p>
          Submit your details for admin review. Selling tools unlock after
          approval.
        </p>
        <form onSubmit={handleSubmit((values) => application.mutate(values))}>
          <label>
            Store name
            <input required minLength="2" {...register("storeName")} />
          </label>
          <label>
            Business name
            <input {...register("businessName")} />
          </label>
          <label>
            Business address
            <input {...register("businessAddress")} />
          </label>
          <label>
            Phone
            <input {...register("phone")} />
          </label>
          <label>
            PAN number
            <input {...register("panNumber")} />
          </label>
          <button
            className="button button-primary"
            disabled={application.isPending}
          >
            {application.isPending ? "Submitting…" : "Submit application"}
          </button>
        </form>
      </section>
    </main>
  );
}
