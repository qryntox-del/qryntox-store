# QRYNTOX E-Commerce Website

## Overview
QRYNTOX is a premium, sleek, and minimalist e-commerce web application featuring a dark and grey tone design. It focuses on a modern aesthetic with smooth animations and high-end product presentation.

## Tech Stack
- React 18
- TailwindCSS (Custom Dark Theme Configuration)
- Lucide Icons
- Pure HTML/JS (No Build Tool)

## Project Structure
- `index.html`: Entry point and Tailwind theme configuration.
- `app.js`: Main React application wrapping layout components.
- `products.html` & `products-app.js`: All products listing page.
- `about.html` & `about-app.js`: About us page.
- `admin.html` & `admin-app.js`: Private admin dashboard.
- `components/`: Modular UI components (Header, Hero, FeaturedProducts, ProductsPage, AboutPage, Footer, etc.). Includes dynamic data fetching.
- `trickle/assets/`: JSON files tracking public Unsplash images used.
- `trickle/rules/`: Development rules and guidelines.

## Features
- Custom dark/grey tone UI with glassmorphism effects.
- Animated hero section with staggered entrance.
- Hover-lift and grayscale reveal effects on product cards.
- **Razorpay Integration**: Live payment gateway integration using Razorpay checkout.js with automated order syncing (`Paid - Live` status).
  - **Sam Dashboard / Command Center**: A professional, private admin dashboard (`admin.html`) featuring:
  - **Supplier Analytics**: Real-time cards displaying Today's Sales, Pending Orders, and Low Stock Alerts.
  - **Smart Product Manager**: SKU tracking, Active/Draft status toggles, stock alert badges (<5 units), secure product deletion with confirmation modals, and a Multi-Image Upload component (simulated base64 storage).
  - **Order Processing Logic**: Order status dropdowns that automatically deduct stock from inventory when an order is updated to 'Shipped'.
  - **Customer Inquiries**: Dedicated inbox interface for reviewing and replying to user submissions.
- Fully responsive navigation and layout.
