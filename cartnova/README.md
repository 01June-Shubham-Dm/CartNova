# CartNova

> **Your Style. Your Choice. Your Store.**

A modern, responsive multi-category e-commerce platform built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (PostgreSQL + Auth + Storage).

## Features

- **Storefront**: Homepage with Hero Banner, Shop by Category (8 categories), Trending Products, Special Offers, Best Sellers, New Arrivals, Customer Testimonials, and Newsletter subscription.
- **Catalog & Product Detail**: Search, category filtering, price range filter, sorting, multiple image gallery, quantity selector, Add to Cart, Buy Now, customer reviews, and related products.
- **Cart & Checkout**: Persistent cart (`localStorage`) with automatic subtotal, discount savings, free-shipping threshold (₹999), Cash on Delivery (COD), and Razorpay online payment integration (activates when API keys are set—never simulates payments).
- **Editorial Blog**: Category-filtered journal with SEO-friendly slugs, structured data, social sharing, and related articles.
- **Admin Dashboard (`/admin`)**: Role-protected management for Products & Inventory, Categories, Orders, Discounts & Offers, Blog Posts, Contact Submissions, and Customers.
- **SEO**: Dynamic `sitemap.xml`, `robots.txt`, `llms.txt`, canonical URLs, Open Graph metadata, and JSON-LD (`Organization`, `Product`, `BreadcrumbList`, `BlogPosting`).

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.local.example` to `.env.local` and fill in your Supabase credentials:
   ```bash
   cp .env.local.example .env.local
   ```

3. **Set up Supabase Database & Storage**:
   - Open your Supabase project's **SQL Editor**.
   - Run [`supabase/schema.sql`](supabase/schema.sql) to create tables, indexes, RLS policies, and the `product-images` storage bucket.
   - Run [`supabase/seed.sql`](supabase/seed.sql) to insert all 8 categories, 32 products, product images, blog categories, 4 blog posts, and sample reviews.

4. **Create an Admin Account**:
   - Register an account via `/auth/register`.
   - In Supabase SQL Editor, promote your user to `admin`:
     ```sql
     UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
     ```

5. **Run locally**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
