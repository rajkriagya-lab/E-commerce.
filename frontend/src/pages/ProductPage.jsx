import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { Heart, Minus, Plus, ShoppingBag, Star } from "lucide-react";
import { toast } from "sonner";
import api, { getApiError } from "../lib/api";
import { ErrorState, SkeletonBlock } from "../components/common/States";

const money = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;

export default function ProductPage() {
  const { slug } = useParams();
  const client = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [reviewBusy, setReviewBusy] = useState(false);
  const productQuery = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const response = await api.get(`/products/slug/${slug}`);
      return response.data.data || response.data.product;
    },
  });
  const product = productQuery.data;
  const reviewQuery = useQuery({
    queryKey: ["reviews", product?.id],
    queryFn: async () => (await api.get(`/reviews/product/${product.id}`)).data,
    enabled: Boolean(product?.id),
  });
  const session = useQuery({ queryKey: ["session"], queryFn: async () => (await api.get("/auth/me")).data.user, retry: false });
  if (productQuery.isPending)
    return (
      <main className="store-container product-page">
        <div className="product-detail-layout skeleton-detail" role="status" aria-label="Loading product details">
          <div><SkeletonBlock className="skeleton-detail-image" /><div className="skeleton-detail-thumbs"><SkeletonBlock/><SkeletonBlock/><SkeletonBlock/></div></div>
          <div className="skeleton-detail-copy"><SkeletonBlock className="skeleton-line short"/><SkeletonBlock className="skeleton-heading"/><SkeletonBlock className="skeleton-line medium"/><SkeletonBlock className="skeleton-price"/><SkeletonBlock className="skeleton-paragraph"/><SkeletonBlock className="skeleton-paragraph second"/><SkeletonBlock className="skeleton-action"/></div>
        </div>
      </main>
    );
  if (productQuery.isError || !productQuery.data)
    return (
      <main className="store-container">
        <ErrorState
          message={getApiError(productQuery.error)}
          onRetry={productQuery.refetch}
        />
      </main>
    );
  const photos = (product.image || product.images || [])
    .map((image) => (typeof image === "string" ? image : image.url))
    .filter(Boolean);
  const photo = photos[activeImage];
  const addToCart = async () => {
    try {
      await api.post("/cart/items", { productId: product.id, quantity });
      client.invalidateQueries({ queryKey: ["cart"] });
      toast.success("Added to your cart");
    } catch (error) {
      toast.error(getApiError(error));
    }
  };
  const addToWishlist = async () => {
    try {
      await api.post("/wishlist/items", { productId: product.id });
      client.invalidateQueries({ queryKey: ["wishlist"] });
      toast.success("Saved to your wishlist");
    } catch (error) {
      toast.error(getApiError(error));
    }
  };
  const submitReview = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setReviewBusy(true);
    const form = new FormData(formElement);
    try {
      const { data } = await api.post("/reviews", { productId: product.id, rating: Number(form.get("rating")), title: form.get("title"), comment: form.get("comment") });
      toast.success(data.message || "Review submitted for moderation");
      formElement.reset();
    } catch (error) {
      toast.error(getApiError(error));
    } finally {
      setReviewBusy(false);
    }
  };
  return (
    <main className="store-container product-page">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        {product.category?.slug ? (
          <Link to={`/category/${product.category.slug}`}>
            {product.category.name}
          </Link>
        ) : (
          <span>Shop</span>
        )}
        <span>/</span>
        <span>{product.name}</span>
      </nav>
      <div className="product-detail-layout">
        <div className="product-gallery">
          <div className="detail-image">
            {photo ? (
              <img src={photo} alt={product.name} />
            ) : (
              <div className="image-placeholder">
                <span>{product.name}</span>
              </div>
            )}
          </div>
          {photos.length > 1 && (
            <div className="gallery-thumbnails">
              {photos.map((image, index) => (
                <button
                  key={image}
                  className={activeImage === index ? "selected" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                >
                  <img src={image} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <section className="detail-copy">
          <span className="eyebrow">
            {product.category?.name || "Nexa Market"}
          </span>
          <h1>{product.name}</h1>
          <p className="detail-rating">
            {reviewQuery.isPending ? (
              "Reviews loading"
            ) : reviewQuery.data?.averageRating ? (
              <>
                <Star size={15} fill="currentColor" />{" "}
                {Number(reviewQuery.data.averageRating).toFixed(1)}{" "}
                <span>·</span> {reviewQuery.data.pagination?.total || 0} reviews
              </>
            ) : (
              "No reviews yet"
            )}{" "}
            <span>·</span>{" "}
            {product.seller?.storeName || "Verified marketplace seller"}
          </p>
          <div className="detail-price">{money(product.price)}</div>
          <p className="detail-description">
            {product.description ||
              "A considered find from a trusted marketplace seller."}
          </p>
          <p className="stock-label">
            {product.stock > 0
              ? "In stock and ready to ship"
              : "Currently unavailable"}
          </p>
          <div className="purchase-controls">
            <div className="quantity-control">
              <button
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span>{quantity}</span>
              <button
                onClick={() =>
                  setQuantity((current) =>
                    Math.min(Number(product.stock) || 99, current + 1),
                  )
                }
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
            <button
              disabled={!product.stock}
              className="button button-primary"
              onClick={addToCart}
            >
              <ShoppingBag size={17} /> Add to cart
            </button>
            <button
              className="icon-button"
              onClick={addToWishlist}
              aria-label="Add to wishlist"
            >
              <Heart size={19} />
            </button>
          </div>
        </section>
      </div>
      <section className="reviews-section">
        <h2>Customer reviews</h2>
        {!session.isError && session.data && <form className="review-form chart-panel" onSubmit={submitReview}><h3>Write a review</h3><p className="muted">Reviews are available after a delivered purchase and are checked before publication.</p><label>Rating<select name="rating" defaultValue="5"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Bad</option></select></label><label>Title<input name="title" maxLength="160" /></label><label>Your review<textarea name="comment" rows="4" maxLength="5000" /></label><button className="button button-outline" disabled={reviewBusy}>{reviewBusy ? "Submitting…" : "Submit review"}</button></form>}
        {reviewQuery.isError ? (
          <p className="muted">Reviews could not be loaded.</p>
        ) : reviewQuery.isPending ? (
          <p className="muted">Loading customer reviews…</p>
        ) : reviewQuery.data?.reviews?.length ? (
          reviewQuery.data.reviews.map((review) => (
            <article className="review-row" key={review.id}>
              <div>
                <strong>{review.user?.name || "Nexa customer"}</strong>
                <span>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)} ·{" "}
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>
              {review.title && <h3>{review.title}</h3>}
              {review.comment && <p>{review.comment}</p>}
            </article>
          ))
        ) : (
          <p className="muted">
            There are no approved reviews for this product yet.
          </p>
        )}
      </section>
    </main>
  );
}
