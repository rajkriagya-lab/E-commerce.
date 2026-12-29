import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, ListSkeleton, SkeletonBlock } from "../components/common/States";

export default function AccountPage() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const user = useQuery({
    queryKey: ["session"],
    queryFn: async () => (await api.get("/auth/me")).data.user,
    retry: false,
  });
  const addresses = useQuery({
    queryKey: ["addresses"],
    queryFn: async () => (await api.get("/address")).data.addresses || [],
    enabled: user.isSuccess && ["CUSTOMER", "SELLER"].includes(user.data?.role),
  });
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { country: "Nepal" },
  });
  const addAddress = useMutation({
    mutationFn: (data) => api.post("/address", data),
    onSuccess: () => {
      reset({ country: "Nepal" });
      client.invalidateQueries({ queryKey: ["addresses"] });
      toast.success("Address saved");
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  const updateProfile = useMutation({
    mutationFn: (data) => api.patch("/users/me", data),
    onSuccess: ({ data }) => {
      client.setQueryData(["session"], data.user);
      toast.success("Profile updated");
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  if (user.isPending)
    return (
      <main className="store-container customer-page">
        <div className="account-loading-skeleton" role="status" aria-label="Loading your account">
          <SkeletonBlock className="skeleton-heading"/><SkeletonBlock className="skeleton-line medium"/><ListSkeleton rows={2}/>
        </div>
      </main>
    );
  if (user.isError)
    return (
      <main className="store-container customer-page">
        <div className="account-signin">
          <span className="eyebrow">Your Nexa account</span>
          <h1>Sign in to continue</h1>
          <p>Manage your profile, addresses, orders, and saved products.</p>
          <Link className="button button-primary" to="/login?next=%2Faccount">
            Sign in
          </Link>
        </div>
      </main>
    );
  return (
    <main className="store-container customer-page">
      <div className="account-heading">
        <div>
          <span className="eyebrow">Your Nexa account</span>
          <h1>Hello, {user.data.name}</h1>
          <p>{user.data.email}</p>
        </div>
        <button
          className="text-button"
          onClick={async () => {
            try {
              await api.post("/auth/logout");
              localStorage.removeItem("nexa-token");
              client.clear();
              navigate("/");
            } catch (error) {
              toast.error(getApiError(error));
            }
          }}
        >
          Sign out
        </button>
      </div>
      <div className="account-shortcuts">
        <Link to="/account/security"><strong>Account security</strong><span>Change your password</span></Link>
        {user.data.role === "ADMIN" && <Link to="/admin/dashboard"><strong>Admin dashboard</strong><span>Manage the marketplace</span></Link>}
        {user.data.role === "SELLER" && <Link to="/seller/dashboard"><strong>Seller dashboard</strong><span>Manage your store</span></Link>}
        {["CUSTOMER", "SELLER"].includes(user.data.role) && <>
        <Link to="/account/addresses"><strong>Delivery addresses</strong><span>Manage saved delivery locations</span></Link>
        <Link to="/orders">
          <strong>My orders</strong>
          <span>Track purchases from Nexa sellers</span>
        </Link>
        <Link to="/wishlist">
          <strong>Wishlist</strong>
          <span>Products saved for later</span>
        </Link>
        {user.data.role === "CUSTOMER" && <Link to="/seller/register">
          <strong>Become a seller</strong>
          <span>Apply to sell on Nexa Market</span>
        </Link>}
        </>}
      </div>
      <section className="address-book account-profile">
        <h2>Profile information</h2>
        <form
          className="address-form"
          onSubmit={(event) => {
            event.preventDefault();
            const data = Object.fromEntries(new FormData(event.currentTarget));
            updateProfile.mutate(data);
          }}
        >
          <div className="form-grid">
            <label>
              Name
              <input required name="name" defaultValue={user.data.name} />
            </label>
            <label>
              Email
              <input
                required
                type="email"
                name="email"
                defaultValue={user.data.email}
              />
            </label>
            <label>
              Phone
              <input
                required
                name="phone"
                defaultValue={user.data.phone || ""}
                placeholder="+977 98XXXXXXXX"
              />
            </label>
          </div>
          <button
            className="button button-primary"
            disabled={updateProfile.isPending}
          >
            {updateProfile.isPending ? "Saving…" : "Save profile"}
          </button>
        </form>
      </section>
      {["CUSTOMER", "SELLER"].includes(user.data.role) && <section className="address-book">
        <h2>Delivery addresses</h2>
        {addresses.isPending ? (
          <ListSkeleton rows={2} />
        ) : addresses.isError ? (
          <ErrorState
            message={getApiError(addresses.error)}
            onRetry={addresses.refetch}
          />
        ) : addresses.data.length ? (
          addresses.data.map((address) => (
            <div className="saved-address" key={address.id}>
              <strong>
                {address.fullName}
                {address.isDefault ? " · Default" : ""}
              </strong>
              <span>
                {address.street}, {address.city},{" "}
                {address.district || address.province}
              </span>
              <span>{address.phone}</span>
            </div>
          ))
        ) : (
          <p className="muted">No saved addresses yet. Add one for checkout.</p>
        )}
        <form
          className="address-form"
          onSubmit={handleSubmit((data) => addAddress.mutate(data))}
        >
          <h3>Add an address</h3>
          <div className="form-grid">
            <label>
              Full name
              <input required {...register("fullName")} />
            </label>
            <label>
              Phone
              <input required {...register("phone")} />
            </label>
            <label className="wide-field">
              Street address
              <input required {...register("street")} />
            </label>
            <label>
              City
              <input required {...register("city")} />
            </label>
            <label>
              District
              <input {...register("district")} />
            </label>
            <label>
              Province
              <input {...register("province")} />
            </label>
            <label>
              Ward number
              <input
                type="number"
                min="1"
                max="35"
                {...register("wardNumber")}
              />
            </label>
          </div>
          <button
            className="button button-primary"
            disabled={addAddress.isPending}
          >
            {addAddress.isPending ? "Saving…" : "Save address"}
          </button>
        </form>
      </section>}
    </main>
  );
}
