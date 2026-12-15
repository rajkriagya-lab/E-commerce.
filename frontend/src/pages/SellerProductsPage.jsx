import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Check, Plus, Trash2 } from "lucide-react";
import api, { getApiError } from "../lib/api";
import { ErrorState, LoadingState } from "../components/common/States";

export default function SellerProductsPage() {
  const client = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const products = useQuery({
    queryKey: ["seller-products"],
    queryFn: async () =>
      (await api.get("/sellers/products")).data.products || [],
    retry: false,
  });
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => (await api.get("/categories")).data.categories || [],
  });
  const { register, handleSubmit, reset } = useForm();
  const created = useMutation({
    mutationFn: (values) =>
      api.post("/sellers/products", {
        ...values,
        price: Number(values.price),
        stock: Number(values.stock),
        isActive: true,
      }),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Product saved for review");
      reset();
      setFormOpen(false);
      client.invalidateQueries({ queryKey: ["seller-products"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  const remove = useMutation({
    mutationFn: (id) => api.delete(`/sellers/products/${id}`),
    onSuccess: ({ data }) => {
      toast.success(data.message || "Product removed");
      client.invalidateQueries({ queryKey: ["seller-products"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  const submitReview = useMutation({
    mutationFn: (id) => api.post(`/sellers/products/${id}/submit`),
    onSuccess: ({ data }) => {
      toast.success(data.message);
      client.invalidateQueries({ queryKey: ["seller-products"] });
    },
    onError: (error) => toast.error(getApiError(error)),
  });
  if (products.isPending)
    return (
      <main className="store-container dashboard-page">
        <LoadingState label="Loading seller products" />
      </main>
    );
  if (products.isError)
    return (
      <main className="store-container dashboard-page">
        <ErrorState
          message={getApiError(products.error)}
          onRetry={products.refetch}
        />
      </main>
    );
  return (
    <main className="store-container dashboard-page">
      <div className="dashboard-top">
        <div>
          <span className="eyebrow">Seller workspace</span>
          <h1>Products</h1>
          <p>Manage your listings and submit new products for review.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => setFormOpen((open) => !open)}
        >
          <Plus size={16} />
          {formOpen ? "Close form" : "Add product"}
        </button>
        <Link className="text-button" to="/seller/products/new">Open full product form</Link>
      </div>
      {formOpen && (
        <form
          className="product-create-form"
          onSubmit={handleSubmit((values) => created.mutate(values))}
        >
          <h2>New product</h2>
          <div className="form-grid">
            <label>
              Product name
              <input required {...register("name")} />
            </label>
            <label>
              Category
              <select required {...register("categoryId")} defaultValue="">
                <option value="" disabled>
                  Select category
                </option>
                {(categories.data || []).map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Price (NPR)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                {...register("price")}
              />
            </label>
            <label>
              Available stock
              <input
                required
                type="number"
                min="0"
                step="1"
                {...register("stock")}
              />
            </label>
            <label>
              Brand
              <input {...register("brand")} />
            </label>
            <label>
              Description
              <input {...register("description")} />
            </label>
          </div>
          <button
            className="button button-primary"
            disabled={created.isPending}
          >
            {created.isPending ? "Saving…" : "Create product"}
          </button>
        </form>
      )}
      <section className="chart-panel">
        <div className="panel-heading">
          <h2>Your listings</h2>
          <span>{products.data.length} products</span>
        </div>
        {products.data.length ? (
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.data.map((product) => (
                  <tr key={product.id}>
                    <td>{product.name}</td>
                    <td>{product.category?.name || "—"}</td>
                    <td>Rs. {Number(product.price).toLocaleString("en-IN")}</td>
                    <td>{product.stock}</td>
                    <td>
                      <span className="status-pill">{product.status}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        {product.status !== "APPROVED" && (
                          <button
                            className="mini-button"
                            onClick={() => submitReview.mutate(product.id)}
                            aria-label="Submit product for review"
                          >
                            <Check size={14} /> Submit
                          </button>
                        )}
                        <Link className="mini-button" to={`/seller/products/${product.id}/edit`}>Edit</Link>
                        <button
                          className="mini-icon"
                          onClick={() => {
                            if (window.confirm(`Delete “${product.name}”?`))
                              remove.mutate(product.id);
                          }}
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            No products yet. Add a product to begin your seller catalog.
          </p>
        )}
      </section>
    </main>
  );
}
