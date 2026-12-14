import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
export default function AdminApprovalsPage() {
  const [tab, setTab] = useState("sellers");
  const client = useQueryClient();
  const sellers = useQuery({
    queryKey: ["admin-seller-approvals"],
    queryFn: async () =>
      (await api.get("/admin/sellers/pending")).data.sellers || [],
    retry: false,
    enabled: tab === "sellers",
  });
  const products = useQuery({
    queryKey: ["admin-product-approvals"],
    queryFn: async () =>
      (await api.get("/admin/products/pending")).data.products || [],
    retry: false,
    enabled: tab === "products",
  });
  const action = useMutation({
    mutationFn: ({ type, id, decision }) =>
      api.post(`/admin/${type}/${id}/${decision}`),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Review saved");
      client.invalidateQueries({ queryKey: ["admin-seller-approvals"] });
      client.invalidateQueries({ queryKey: ["admin-product-approvals"] });
      client.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  const query = tab === "sellers" ? sellers : products;
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top">
        <div>
          <span className="eyebrow">Administration</span>
          <h1>Approval queues</h1>
          <p>
            Review seller applications and product listings from the marketplace
            database.
          </p>
        </div>
      </div>
      <div className="approval-tabs">
        <button
          className={tab === "sellers" ? "selected" : ""}
          onClick={() => setTab("sellers")}
        >
          Sellers
        </button>
        <button
          className={tab === "products" ? "selected" : ""}
          onClick={() => setTab("products")}
        >
          Products
        </button>
      </div>
      {query.isPending ? (
        <LoadingState label={`Loading ${tab} awaiting review`} />
      ) : query.isError ? (
        <ErrorState
          message={getApiError(query.error)}
          onRetry={query.refetch}
        />
      ) : query.data.length ? (
        <div className="approval-list">
          {tab === "sellers"
            ? query.data.map((seller) => (
                <article className="approval-card" key={seller.id}>
                  <div className="approval-copy">
                    <strong>{seller.storeName}</strong>
                    <span>
                      {seller.businessName ||
                        seller.user?.name ||
                        seller.user?.email}
                    </span>
                    <small>
                      {seller.businessAddress ||
                        "Business address not provided"}{" "}
                      · Applied{" "}
                      {new Date(seller.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  <div className="approval-actions">
                    <button
                      className="button button-outline"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Reject seller application for ${seller.storeName}?`,
                          )
                        )
                          action.mutate({
                            type: "sellers",
                            id: seller.id,
                            decision: "reject",
                          });
                      }}
                    >
                      Reject
                    </button>
                    <button
                      className="button button-primary"
                      onClick={() =>
                        action.mutate({
                          type: "sellers",
                          id: seller.id,
                          decision: "approve",
                        })
                      }
                    >
                      Approve
                    </button>
                  </div>
                </article>
              ))
            : query.data.map((product) => (
                <article className="approval-card" key={product.id}>
                  <div className="approval-copy">
                    <strong>{product.name}</strong>
                    <span>
                      {product.category?.name || "Uncategorized"} ·{" "}
                      {money(product.price)}
                    </span>
                    <small>
                      {product.seller?.storeName || "Seller"} · {product.stock}{" "}
                      in stock
                    </small>
                  </div>
                  <div className="approval-actions">
                    <button
                      className="button button-outline"
                      onClick={() => {
                        if (window.confirm(`Reject “${product.name}”?`))
                          action.mutate({
                            type: "products",
                            id: product.id,
                            decision: "reject",
                          });
                      }}
                    >
                      Reject
                    </button>
                    <button
                      className="button button-primary"
                      onClick={() =>
                        action.mutate({
                          type: "products",
                          id: product.id,
                          decision: "approve",
                        })
                      }
                    >
                      Approve
                    </button>
                  </div>
                </article>
              ))}
        </div>
      ) : (
        <div className="chart-panel">
          <p className="muted">There are no {tab} awaiting review.</p>
        </div>
      )}
    </main>
  );
}
