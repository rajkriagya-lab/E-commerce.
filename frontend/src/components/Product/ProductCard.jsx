import { Heart, Star } from "lucide-react";
import { Link } from "react-router-dom";

const money = (amount) => `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;

export default function ProductCard({ product, onWishlist }) {
  const image =
    product.image?.[0]?.url || product.images?.[0]?.url || product.images?.[0];
  const rating = Number(product.averageRating || product.rating || 0);
  return (
    <article className="product-card">
      <Link
        className="product-image-wrap"
        to={`/products/${product.slug || product.id}`}
        aria-label={`View ${product.name}`}
      >
        {image ? (
          <img src={image} alt={product.name} loading="lazy" />
        ) : (
          <div className="image-placeholder">
            <span>{product.category?.name || "Nexa Market"}</span>
          </div>
        )}
      </Link>
      {onWishlist && (
        <button
          className="wishlist-toggle"
          onClick={() => onWishlist(product)}
          aria-label={`Save ${product.name} to wishlist`}
        >
          <Heart size={18} />
        </button>
      )}
      <div className="product-copy">
        <Link
          to={`/products/${product.slug || product.id}`}
          className="product-name"
        >
          {product.name}
        </Link>
        <strong className="product-price">{money(product.price)}</strong>
        {product.compareAtPrice && (
          <span className="product-old-price">
            {money(product.compareAtPrice)}
          </span>
        )}
        <span className="product-rating">
          <Star size={13} fill="currentColor" />{" "}
          {rating ? rating.toFixed(1) : "New"}
          {product._count?.reviews
            ? ` · ${product._count.reviews} reviews`
            : ""}
        </span>
      </div>
    </article>
  );
}
