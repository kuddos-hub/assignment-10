import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  ShoppingCart,
  Search,
  LogIn,
  LogOut,
  PackageCheck,
  Store,
  Plus,
  Minus,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";
import {
  fetchProducts,
  selectCategories,
  selectFilteredProducts,
  selectProductsStatus,
  selectProductsError,
  selectCartItems,
  selectCartCount,
  selectCartTotals,
  setSearch,
  setCategory,
  setSortBy,
  setPromoCode,
  resetFilters,
  addToCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  loginUser,
  logoutUser,
  clearAuthError,
  placeOrder,
  clearLastConfirmedOrder,
} from "./store";

export default function App() {
  const dispatch = useDispatch();

  const status = useSelector(selectProductsStatus);
  const error = useSelector(selectProductsError);
  const categories = useSelector(selectCategories);
  const products = useSelector(selectFilteredProducts);

  const search = useSelector((state) => state.filters.search);
  const category = useSelector((state) => state.filters.category);
  const sortBy = useSelector((state) => state.filters.sortBy);
  const promoCode = useSelector((state) => state.filters.promoCode);

  const cartItems = useSelector(selectCartItems);
  const cartCount = useSelector(selectCartCount);
  const totals = useSelector(selectCartTotals);

  const auth = useSelector((state) => state.auth);
  const ordersState = useSelector((state) => state.orders);

  const [activeTab, setActiveTab] = useState("shop");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginName, setLoginName] = useState("Deepanjana");
  const [loginEmail, setLoginEmail] = useState("student@example.com");
  const [promoInput, setPromoInput] = useState(promoCode || "");
  const [shippingAddress, setShippingAddress] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchProducts());
    }
  }, [dispatch, status]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser({ name: loginName, email: loginEmail }));
  };

  useEffect(() => {
    if (auth.isAuthenticated && showLoginModal) {
      setShowLoginModal(false);
    }
  }, [auth.isAuthenticated, showLoginModal]);

  const handleApplyPromo = (e) => {
    e.preventDefault();
    dispatch(setPromoCode(promoInput));
  };

  const handleCheckoutSubmit = (e) => {
    e.preventDefault();
    setCheckoutError("");

    if (!auth.isAuthenticated) {
      setShowLoginModal(true);
      return;
    }

    if (cartItems.length === 0) {
      setCheckoutError("Your cart is empty.");
      return;
    }

    if (!shippingAddress.trim()) {
      setCheckoutError("Please enter a shipping address to place the order.");
      return;
    }

    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleString(),
      customer: auth.user,
      shippingAddress: shippingAddress.trim(),
      items: cartItems,
      totals,
      promoCode: totals.promoApplied ? promoCode : null,
      status: "Confirmed",
    };

    dispatch(placeOrder(newOrder));
    dispatch(clearCart());
    setShippingAddress("");
    setActiveTab("orders");
  };

  return (
    <div className="app-container">
      <header className="topbar">
        <div className="topbar-title">
          <h1>Redux Storefront</h1>
          <p>Fake Store API • Entity Adapter • Async Thunk • Custom Middleware</p>
        </div>

        <div className="topbar-actions">
          {auth.isAuthenticated ? (
            <>
              <span style={{ fontSize: "13px", fontWeight: 600 }}>
                Hi, {auth.user?.name}
              </span>
              <button
                className="btn"
                onClick={() => {
                  dispatch(logoutUser());
                  if (activeTab === "orders") setActiveTab("shop");
                }}
              >
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <button
              className="btn btn-primary"
              onClick={() => {
                dispatch(clearAuthError());
                setShowLoginModal(true);
              }}
            >
              <LogIn size={15} /> Login
            </button>
          )}
        </div>
      </header>

      <nav className="nav-tabs">
        <button
          className={`btn ${activeTab === "shop" ? "btn-active" : ""}`}
          onClick={() => setActiveTab("shop")}
        >
          <Store size={15} /> Products ({products.length})
        </button>
        <button
          className={`btn ${activeTab === "cart" ? "btn-active" : ""}`}
          onClick={() => setActiveTab("cart")}
        >
          <ShoppingCart size={15} /> Cart ({cartCount})
        </button>
        <button
          className={`btn ${activeTab === "orders" ? "btn-active" : ""}`}
          onClick={() => setActiveTab("orders")}
        >
          <PackageCheck size={15} /> Orders ({ordersState.items.length})
        </button>
      </nav>

      {activeTab === "shop" && (
        <>
          <section className="panel">
            <div className="filters-grid">
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => dispatch(setSearch(e.target.value))}
                />
              </div>

              <select
                className="select"
                value={category}
                onChange={(e) => dispatch(setCategory(e.target.value))}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === "all" ? "All Categories" : cat}
                  </option>
                ))}
              </select>

              <select
                className="select"
                value={sortBy}
                onChange={(e) => dispatch(setSortBy(e.target.value))}
              >
                <option value="default">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Rating: High to Low</option>
              </select>

              <button
                className="btn"
                onClick={() => {
                  dispatch(resetFilters());
                  setPromoInput("");
                }}
              >
                <Search size={15} /> Reset Filters
              </button>
            </div>
          </section>

          {status === "loading" && (
            <div className="panel alert-info">Loading products from Fake Store API...</div>
          )}

          {status === "failed" && (
            <div className="panel alert-error">
              <p style={{ marginBottom: "10px" }}>Error: {error}</p>
              <button className="btn" onClick={() => dispatch(fetchProducts())}>
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          {status === "succeeded" && products.length === 0 && (
            <div className="panel">
              <p style={{ marginBottom: "10px" }}>No products match your search/filter.</p>
              <button className="btn btn-primary" onClick={() => dispatch(resetFilters())}>
                Clear Filters
              </button>
            </div>
          )}

          {status === "succeeded" && products.length > 0 && (
            <section className="products-grid">
              {products.map((product) => (
                <article key={product.id} className="product-card">
                  <div>
                    <div className="product-img-wrap">
                      <img src={product.image} alt={product.title} />
                    </div>
                    <div style={{ marginTop: "10px" }}>
                      <span className="category-badge">{product.category}</span>
                    </div>
                    <h2 className="product-title" style={{ marginTop: "8px" }}>
                      {product.title}
                    </h2>
                  </div>

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <span className="product-price">${product.price.toFixed(2)}</span>
                      <span style={{ fontSize: "12px", color: "#6b7280" }}>
                        ★ {product.rating?.rate ?? "N/A"}
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="btn"
                        style={{ flex: 1, justifyContent: "center" }}
                        onClick={() => setSelectedProduct(product)}
                      >
                        Details
                      </button>
                      <button
                        className="btn btn-primary"
                        style={{ flex: 1, justifyContent: "center" }}
                        onClick={() => dispatch(addToCart(product))}
                      >
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
        </>
      )}

      {activeTab === "cart" && (
        <section className="cart-layout">
          <div className="panel">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
              }}
            >
              <h2>Shopping Cart ({cartCount} items)</h2>
              {cartItems.length > 0 && (
                <button className="btn btn-danger" onClick={() => dispatch(clearCart())}>
                  Clear Cart
                </button>
              )}
            </div>

            {cartItems.length === 0 ? (
              <p style={{ color: "#6b7280", padding: "16px 0" }}>
                Your cart is empty. Add products from the Products tab.
              </p>
            ) : (
              cartItems.map((item) => (
                <div key={item.productId} className="cart-item">
                  <img src={item.image} alt={item.title} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: "14px" }}>{item.title}</div>
                    <div style={{ fontSize: "13px", color: "#6b7280", marginTop: "2px" }}>
                      ${item.price.toFixed(2)} each
                    </div>
                  </div>

                  <div className="qty-controls">
                    <button
                      className="btn"
                      onClick={() =>
                        dispatch(
                          updateQuantity({
                            productId: item.productId,
                            quantity: item.quantity - 1,
                          })
                        )
                      }
                    >
                      <Minus size={14} />
                    </button>
                    <span style={{ fontWeight: 600, minWidth: "20px", textAlign: "center" }}>
                      {item.quantity}
                    </span>
                    <button
                      className="btn"
                      onClick={() =>
                        dispatch(
                          updateQuantity({
                            productId: item.productId,
                            quantity: item.quantity + 1,
                          })
                        )
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div style={{ fontWeight: 700, minWidth: "70px", textAlign: "right" }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>

                  <button
                    className="btn"
                    onClick={() => dispatch(removeFromCart(item.productId))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="panel">
            <h2 style={{ marginBottom: "14px" }}>Order Summary</h2>

            <form
              onSubmit={handleApplyPromo}
              style={{ display: "flex", gap: "8px", marginBottom: "14px" }}
            >
              <input
                type="text"
                className="input"
                placeholder="Promo code (try SAVE10)"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
              <button type="submit" className="btn">
                Apply
              </button>
            </form>

            {totals.promoApplied && (
              <div className="alert-info">Promo code SAVE10 applied (10% off).</div>
            )}

            <div className="summary-row">
              <span>Subtotal</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Discount</span>
              <span>-${totals.discount.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Estimated Tax (18%)</span>
              <span>${totals.tax.toFixed(2)}</span>
            </div>
            <div className="summary-total">
              <span>Total</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>

            {!auth.isAuthenticated ? (
              <div className="alert-info">
                Please log in to complete checkout.
                <div style={{ marginTop: "8px" }}>
                  <button
                    className="btn btn-primary"
                    onClick={() => setShowLoginModal(true)}
                  >
                    Login to Checkout
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckoutSubmit}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                  Shipping Address
                </label>
                <input
                  type="text"
                  className="input"
                  style={{ marginBottom: "10px" }}
                  placeholder="Enter delivery address..."
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                />
                {checkoutError && <div className="alert-error">{checkoutError}</div>}
                <button
                  type="submit"
                  className="btn btn-success"
                  style={{ width: "100%", justifyContent: "center" }}
                  disabled={cartItems.length === 0}
                >
                  Place Order
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {activeTab === "orders" && (
        <section className="panel">
          {!auth.isAuthenticated ? (
            <div>
              <h2 style={{ marginBottom: "8px" }}>Protected Route: Order History</h2>
              <p style={{ color: "#6b7280", marginBottom: "14px" }}>
                Sign in to view your confirmed orders and order history.
              </p>
              <button
                className="btn btn-primary"
                onClick={() => setShowLoginModal(true)}
              >
                <LogIn size={15} /> Sign In Now
              </button>
            </div>
          ) : (
            <div>
              <h2 style={{ marginBottom: "14px" }}>
                Orders for {auth.user?.name} ({auth.user?.email})
              </h2>

              {ordersState.lastConfirmedOrder && (
                <div className="alert-info">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong>
                      Order Confirmed! ID: {ordersState.lastConfirmedOrder.id} • Total: $
                      {ordersState.lastConfirmedOrder.totals.total.toFixed(2)}
                    </strong>
                    <button
                      className="btn"
                      onClick={() => dispatch(clearLastConfirmedOrder())}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {ordersState.items.length === 0 ? (
                <p style={{ color: "#6b7280" }}>No orders placed yet.</p>
              ) : (
                ordersState.items.map((ord) => (
                  <div key={ord.id} className="order-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "8px",
                        marginBottom: "8px",
                      }}
                    >
                      <strong>Order #{ord.id}</strong>
                      <span style={{ fontSize: "13px", color: "#6b7280" }}>{ord.date}</span>
                    </div>
                    <p style={{ fontSize: "13px", marginBottom: "6px" }}>
                      <strong>Address:</strong> {ord.shippingAddress}
                    </p>
                    <p style={{ fontSize: "13px", marginBottom: "6px" }}>
                      <strong>Items:</strong>{" "}
                      {ord.items.map((i) => `${i.title} (x${i.quantity})`).join(", ")}
                    </p>
                    <p style={{ fontSize: "14px", fontWeight: 700 }}>
                      Paid Total: ${ord.totals.total.toFixed(2)}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
              <span className="category-badge">{selectedProduct.category}</span>
              <button className="btn" onClick={() => setSelectedProduct(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="product-img-wrap" style={{ margin: "14px 0", height: "200px" }}>
              <img src={selectedProduct.image} alt={selectedProduct.title} />
            </div>
            <h2 style={{ fontSize: "18px", marginBottom: "8px" }}>{selectedProduct.title}</h2>
            <p style={{ fontSize: "14px", color: "#4b5563", lineHeight: 1.5, marginBottom: "14px" }}>
              {selectedProduct.description}
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span className="product-price">${selectedProduct.price.toFixed(2)}</span>
              <button
                className="btn btn-primary"
                onClick={() => {
                  dispatch(addToCart(selectedProduct));
                  setSelectedProduct(null);
                }}
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {showLoginModal && (
        <div className="modal-backdrop" onClick={() => setShowLoginModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
              <h2>Simulated User Login</h2>
              <button className="btn" onClick={() => setShowLoginModal(false)}>
                <X size={15} />
              </button>
            </div>

            {auth.error && <div className="alert-error">{auth.error}</div>}

            <form onSubmit={handleLoginSubmit}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>
                Name
              </label>
              <input
                type="text"
                className="input"
                style={{ marginBottom: "12px" }}
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
              />

              <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>
                Email
              </label>
              <input
                type="email"
                className="input"
                style={{ marginBottom: "14px" }}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />

              <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                Sign In
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}