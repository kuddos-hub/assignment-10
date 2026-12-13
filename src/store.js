import {
  configureStore,
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  createSlice,
} from "@reduxjs/toolkit";

const STORAGE_KEY = "ecommerce_redux_state_v1";

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return {
      cart: parsed.cart || { items: [] },
      filters: parsed.filters || {
        search: "",
        category: "all",
        sortBy: "default",
        promoCode: "",
      },
      auth: parsed.auth || {
        isAuthenticated: false,
        user: null,
        error: null,
      },
      orders: parsed.orders || {
        items: [],
        lastConfirmedOrder: null,
      },
    };
  } catch {
    return undefined;
  }
}

export const fetchProducts = createAsyncThunk(
  "products/fetchProducts",
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch("https://fakestoreapi.com/products");
      if (!response.ok) {
        return rejectWithValue(`Failed to fetch products (Status ${response.status})`);
      }
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        return rejectWithValue("No products returned by API.");
      }
      return data;
    } catch (error) {
      return rejectWithValue(error.message || "Network error while fetching products.");
    }
  }
);

const productsAdapter = createEntityAdapter({
  selectId: (product) => product.id,
  sortComparer: (a, b) => a.id - b.id,
});

const productsSlice = createSlice({
  name: "products",
  initialState: productsAdapter.getInitialState({
    status: "idle",
    error: null,
  }),
  reducers: {
    clearProductsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.error = null;
        productsAdapter.setAll(state, action.payload);
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Could not load products.";
      });
  },
});

const filtersSlice = createSlice({
  name: "filters",
  initialState: {
    search: "",
    category: "all",
    sortBy: "default",
    promoCode: "",
  },
  reducers: {
    setSearch(state, action) {
      state.search = action.payload;
    },
    setCategory(state, action) {
      state.category = action.payload;
    },
    setSortBy(state, action) {
      state.sortBy = action.payload;
    },
    setPromoCode(state, action) {
      state.promoCode = action.payload.trim().toUpperCase();
    },
    resetFilters(state) {
      state.search = "";
      state.category = "all";
      state.sortBy = "default";
      state.promoCode = "";
    },
  },
});

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: [],
  },
  reducers: {
    addToCart(state, action) {
      const product = action.payload;
      const existing = state.items.find((item) => item.productId === product.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({
          productId: product.id,
          title: product.title,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity: 1,
        });
      }
    },
    updateQuantity(state, action) {
      const { productId, quantity } = action.payload;
      if (quantity <= 0) {
        state.items = state.items.filter((item) => item.productId !== productId);
        return;
      }
      const existing = state.items.find((item) => item.productId === productId);
      if (existing) {
        existing.quantity = quantity;
      }
    },
    removeFromCart(state, action) {
      const productId = action.payload;
      state.items = state.items.filter((item) => item.productId !== productId);
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    isAuthenticated: false,
    user: null,
    error: null,
  },
  reducers: {
    loginUser(state, action) {
      const { name, email } = action.payload;
      if (!email || !email.includes("@")) {
        state.error = "Please enter a valid email address.";
        return;
      }
      state.isAuthenticated = true;
      state.user = {
        name: name?.trim() || "Shopper",
        email: email.trim(),
      };
      state.error = null;
    },
    logoutUser(state) {
      state.isAuthenticated = false;
      state.user = null;
      state.error = null;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
});

const ordersSlice = createSlice({
  name: "orders",
  initialState: {
    items: [],
    lastConfirmedOrder: null,
  },
  reducers: {
    placeOrder(state, action) {
      const order = action.payload;
      state.items.unshift(order);
      state.lastConfirmedOrder = order;
    },
    clearLastConfirmedOrder(state) {
      state.lastConfirmedOrder = null;
    },
  },
});

const analyticsAndPersistenceMiddleware = (storeAPI) => (next) => (action) => {
  const result = next(action);
  const state = storeAPI.getState();

  if (typeof action.type === "string" && !action.type.startsWith("products/")) {
    console.debug("[Redux Analytics]", action.type, {
      cartCount: state.cart.items.reduce((acc, i) => acc + i.quantity, 0),
      isAuthenticated: state.auth.isAuthenticated,
    });
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        cart: state.cart,
        filters: state.filters,
        auth: state.auth,
        orders: state.orders,
      })
    );
  } catch {
    // Ignore storage errors
  }

  return result;
};

export const store = configureStore({
  reducer: {
    products: productsSlice.reducer,
    filters: filtersSlice.reducer,
    cart: cartSlice.reducer,
    auth: authSlice.reducer,
    orders: ordersSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(analyticsAndPersistenceMiddleware),
  preloadedState: loadPersistedState(),
});

const adapterSelectors = productsAdapter.getSelectors((state) => state.products);

export const selectAllProducts = adapterSelectors.selectAll;
export const selectProductById = (state, productId) =>
  adapterSelectors.selectById(state, productId);
export const selectProductsStatus = (state) => state.products.status;
export const selectProductsError = (state) => state.products.error;

export const selectCategories = createSelector([selectAllProducts], (products) => {
  const unique = Array.from(new Set(products.map((p) => p.category)));
  return ["all", ...unique];
});

export const selectFilteredProducts = createSelector(
  [
    selectAllProducts,
    (state) => state.filters.search,
    (state) => state.filters.category,
    (state) => state.filters.sortBy,
  ],
  (products, search, category, sortBy) => {
    const q = search.trim().toLowerCase();
    const filtered = products.filter((item) => {
      const matchesCategory = category === "all" || item.category === category;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    const sorted = [...filtered];
    if (sortBy === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sortBy === "rating-desc")
      sorted.sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));

    return sorted;
  }
);

export const selectCartItems = (state) => state.cart.items;

export const selectCartCount = createSelector([selectCartItems], (items) =>
  items.reduce((sum, item) => sum + item.quantity, 0)
);

export const selectCartTotals = createSelector(
  [selectCartItems, (state) => state.filters.promoCode],
  (items, promoCode) => {
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountRate = promoCode === "SAVE10" ? 0.1 : 0;
    const discount = subtotal * discountRate;
    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = taxableAmount * 0.18;
    const total = taxableAmount + tax;

    return {
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      total: Number(total.toFixed(2)),
      promoApplied: discountRate > 0,
    };
  }
);

export const { clearProductsError } = productsSlice.actions;
export const { setSearch, setCategory, setSortBy, setPromoCode, resetFilters } =
  filtersSlice.actions;
export const { addToCart, updateQuantity, removeFromCart, clearCart } =
  cartSlice.actions;
export const { loginUser, logoutUser, clearAuthError } = authSlice.actions;
export const { placeOrder, clearLastConfirmedOrder } = ordersSlice.actions;