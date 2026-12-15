import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import api, { getApiError } from "../../lib/api";
import { ErrorState, LoadingState } from "../../components/common/States";

export default function SellerProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [images, setImages] = useState(null);
  const [uploading, setUploading] = useState(false);
  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get("/categories")).data.categories || [] });
  const product = useQuery({ queryKey: ["seller-product", id], queryFn: async () => (await api.get(`/sellers/products/${id}`)).data.product, enabled: editing, retry: false });
  const { register, handleSubmit, reset } = useForm();
  useEffect(() => { if (product.data) reset({ name: product.data.name, categoryId: product.data.categoryId, price: product.data.price, stock: product.data.stock, brand: product.data.brand || "", description: product.data.description || "" }); }, [product.data, reset]);
  const currentImages = images ?? product.data?.image ?? [];
  const save = useMutation({ mutationFn: (values) => api[editing ? "patch" : "post"](editing ? `/sellers/products/${id}` : "/sellers/products", { ...values, price: Number(values.price), stock: Number(values.stock), images: currentImages }), onSuccess: ({ data }) => { toast.success(data.message || "Product saved"); navigate("/seller/products"); }, onError: (error) => toast.error(getApiError(error)) });
  const uploadImages = async (files) => {
    if (!files.length) return;
    setUploading(true);
    const body = new FormData();
    body.append("purpose", "product");
    files.forEach((file) => body.append("images", file));
    try {
      const { data } = await api.post("/uploads/images", body, { headers: { "Content-Type": "multipart/form-data" } });
      setImages(data.images.map((image, index) => ({ url: image.url, position: index, publicId: image.publicId })));
      toast.success(`${data.images.length} image${data.images.length === 1 ? "" : "s"} uploaded`);
    } catch (error) { toast.error(getApiError(error)); }
    finally { setUploading(false); }
  };
  if (categories.isPending || (editing && product.isPending)) return <main className="store-container dashboard-page"><LoadingState label={editing ? "Loading product" : "Preparing product form"} /></main>;
  if (categories.isError || (editing && product.isError)) return <main className="store-container dashboard-page"><ErrorState message={getApiError(categories.error || product.error)} onRetry={() => { categories.refetch(); product.refetch(); }} /></main>;
  return <main className="store-container dashboard-page"><nav className="breadcrumbs"><Link to="/seller/products">Products</Link><span>/</span><span>{editing ? "Edit" : "Add"}</span></nav><span className="eyebrow">Seller workspace</span><h1>{editing ? "Edit product" : "Add product"}</h1><form className="product-create-form" onSubmit={handleSubmit((values) => save.mutate(values))}><div className="form-grid"><label>Product name<input required minLength="2" {...register("name")} /></label><label>Category<select required defaultValue="" {...register("categoryId")}><option value="" disabled>Select category</option>{categories.data.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>Price (NPR)<input required type="number" min="0.01" step="0.01" {...register("price")} /></label><label>Available stock<input required type="number" min="0" step="1" {...register("stock")} /></label><label>Brand<input {...register("brand")} /></label><label>Description<textarea rows="4" {...register("description")} /></label></div><section className="image-upload-field"><label>Product images (JPEG, PNG, WebP; max 5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => uploadImages(Array.from(event.target.files || []))} disabled={uploading} /></label>{uploading && <p role="status">Uploading images…</p>}<div className="product-image-previews">{currentImages.map((image) => <img key={image.url} src={image.url} alt="Product preview" loading="lazy" />)}</div></section><div className="button-row"><button className="button button-primary" disabled={save.isPending || uploading}>{save.isPending ? "Saving…" : editing ? "Save changes" : "Create product"}</button><Link className="button button-outline" to="/seller/products">Cancel</Link></div></form></main>;
}
