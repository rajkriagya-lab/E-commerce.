import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { EmptyState, ErrorState, ListSkeleton } from "../../components/common/States";

const fields = [
  ["fullName", "Full name", true], ["phone", "Phone", true], ["street", "Street address", true],
  ["city", "City", true], ["district", "District"], ["province", "Province"],
  ["municipality", "Municipality"], ["wardNumber", "Ward number"], ["country", "Country", true],
];

function AddressForm({ address, onSave, busy, onCancel }) {
  const { register, handleSubmit } = useForm({ defaultValues: address || { country: "Nepal" } });
  return <form className="address-form" onSubmit={handleSubmit(onSave)}>
    <h2>{address ? "Edit address" : "Add an address"}</h2>
    <div className="form-grid">{fields.map(([name, label, required]) => <label key={name}>
      {label}<input required={required} type={name === "wardNumber" ? "number" : "text"}
        min={name === "wardNumber" ? 1 : undefined} max={name === "wardNumber" ? 35 : undefined} {...register(name)} />
    </label>)}</div>
    <div className="button-row"><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save address"}</button>
      {address && <button type="button" className="button button-outline" onClick={onCancel}>Cancel</button>}</div>
  </form>;
}

export default function Addresses() {
  const [editing, setEditing] = useState(null);
  const [formVersion, setFormVersion] = useState(0);
  const client = useQueryClient();
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: async () => (await api.get("/address")).data.addresses || [] });
  const action = useMutation({
    mutationFn: ({ type, id, values }) => {
      if (type === "delete") return api.delete(`/address/${id}`);
      if (type === "default") return api.patch(`/address/${id}/default`);
      return id ? api.patch(`/address/${id}`, values) : api.post("/address", values);
    },
    onSuccess: ({ data }, variables) => {
      toast.success(data.message || "Address updated");
      client.invalidateQueries({ queryKey: ["addresses"] });
      if (variables.type === "save") { setEditing(null); setFormVersion((value) => value + 1); }
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  return <main className="store-container customer-page">
    <Link className="text-button" to="/account">Back to account</Link>
    <span className="eyebrow">Your account</span><h1>Delivery addresses</h1>
    {addresses.isPending ? <ListSkeleton /> : addresses.isError ? <ErrorState message={getApiError(addresses.error)} onRetry={addresses.refetch} /> :
      addresses.data.length ? <section className="address-book">{addresses.data.map((address) => <div className="saved-address" key={address.id}>
        <strong>{address.fullName}{address.isDefault ? " · Default" : ""}</strong>
        <span>{[address.street, address.city, address.district, address.province, address.country].filter(Boolean).join(", ")}</span>
        <span>{address.phone}</span>
        <div className="button-row"><button className="text-button" onClick={() => setEditing(address)}>Edit</button>
          {!address.isDefault && <button className="text-button" disabled={action.isPending} onClick={() => action.mutate({ type: "default", id: address.id })}>Make default</button>}
          <button className="text-button" disabled={action.isPending} onClick={() => { if (window.confirm("Delete this address?")) { if (editing?.id === address.id) setEditing(null); action.mutate({ type: "delete", id: address.id }); } }}>Delete</button></div>
      </div>)}</section> : <EmptyState title="No saved addresses" message="Add a delivery address below for checkout." />}
    <section className="address-book"><AddressForm key={editing?.id || `new-${formVersion}`} address={editing} busy={action.isPending}
      onCancel={() => setEditing(null)} onSave={(values) => action.mutate({ type: "save", id: editing?.id, values })} /></section>
  </main>;
}
