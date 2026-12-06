# Foodie — Online Food Delivery Platform (MERN)

## Run
Requires Node 18+ and MongoDB running locally (or an Atlas URI).

**Backend**
```
cd server
npm install
cp .env.example .env     # edit MONGO_URI if needed
npm run dev              # http://localhost:5000  (auto-seeds restaurants + blogs on first run)
```
**Frontend**
```
cd client
npm install
npm run dev              # http://localhost:5173  (proxies /api to :5000)
```

## Pages (9)
Home · Restaurant Listing (/restaurants) · Restaurant Details & Menu (/restaurants/:id) · Cart, Checkout & Order Tracking (/checkout) · AI Behavior Dashboard (/ai-dashboard) · About · Contact · Blog Listing (/blog) · Blog Details (/blog/:slug)

## Tasks covered
1. Home & discovery: responsive header, location selector, categories, promo banners, popular restaurants, recommended dishes, search
2. Listing & filtering: cards (cuisine, rating, time, price, offer) + filters for cuisine, rating, distance, price, availability, sort
3. Restaurant & food details: profile, menu categories, veg filter, dish modal with customization, reviews, add-to-cart, wishlist
4. Cart/checkout/tracking: quantities, address, coupons (WELCOME50, SAVE20, FLAT75, FREEDEL), payment UI, confirmation, live status
5. AI behavior analysis: Search → View Restaurant → View Dish → Customize → Add to Cart tracked; dashboard shows recommendations, cuisine analysis, frequent restaurants, favorite categories, ordering patterns, purchase-intent. Use "Simulate activity" to demo.

## API
GET /api/restaurants (search, cuisine, minRating, maxDistance, price, open, sort) · GET /api/restaurants/:id · POST /api/restaurants/:id/reviews · GET /api/dishes/popular · POST /api/coupons/validate · POST /api/orders · GET /api/orders/:id · POST/GET /api/events · GET /api/blogs(/:slug) · POST /api/contact
