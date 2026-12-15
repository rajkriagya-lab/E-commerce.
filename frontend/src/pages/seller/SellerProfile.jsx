import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";
import { toast } from "sonner";

export default function SellerProfile() {
  const client = useQueryClient();
  const profile = useQuery({ queryKey: ["seller-profile"], queryFn: async () => (await api.get("/sellers/profile")).data.seller });
  const save = useMutation({ mutationFn: (values) => api.patch("/sellers/profile", values), onSuccess: ({ data }) => { client.setQueryData(["seller-profile"], data.seller); toast.success(data.message); }, onError: (error) => toast.error(getApiError(error)) });
  if (profile.isPending) return <main className="store-container dashboard-page"><LoadingState label="Loading seller profile" /></main>;
  if (profile.isError) return <main className="store-container dashboard-page"><ErrorState message={getApiError(profile.error)} onRetry={profile.refetch} /></main>;
  const seller = profile.data;
  return <main className="store-container dashboard-page"><span className="eyebrow">Seller workspace</span><h1>Store profile</h1><p>Update the information customers see about your store.</p><form className="auth-panel seller-profile-form" onSubmit={(event) => { event.preventDefault(); save.mutate(Object.fromEntries(new FormData(event.currentTarget))); }}>
    {[ ["storeName", "Store name"], ["businessName", "Business name"], ["storeSlug", "Store URL"], ["businessAddress", "Business address"], ["phone", "Store phone"], ["panNumber", "PAN number"] ].map(([name, label]) => <label key={name}>{label}<input name={name} defaultValue={seller[name] || ""} required={name === "storeName"} /></label>)}
    <label>Description<textarea name="description" rows="4" defaultValue={seller.description || ""} /></label><button className="button button-primary" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save profile"}</button>
  </form></main>;
}
