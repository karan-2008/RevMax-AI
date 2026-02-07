# 🚀 PRODUCT REQUIREMENTS DOCUMENT

### Project Name: **RevMax AI – Dynamic Hotel Pricing System**

---

## 1. OVERVIEW

### 1.1 Product Vision

RevMax AI is an AI-powered hotel revenue optimization platform designed to dynamically adjust hotel room pricing based on real-time demand, occupancy, seasonality, and external factors.

The system consists of two major modules:

1. **Admin AI Dashboard** – used by hotel management
2. **Customer Booking Interface** – used by end users

The goal is to replace static hotel pricing with intelligent, data-driven dynamic pricing to maximize revenue and occupancy.

---

## 2. PROBLEM STATEMENT

Traditional hotel booking systems use static pricing models that do not adapt to:

* Demand fluctuations
* Local events
* Seasonal trends
* Occupancy rates

This results in:

* Revenue leakage
* Poor occupancy optimization
* Inefficient manual pricing
* Lack of transparency

RevMax AI solves this by providing:

* AI-generated optimal pricing
* Forecast analytics
* Automated recommendations
* Explainable AI decisions

---

# 3. SYSTEM ARCHITECTURE

### Tech Stack

| Layer     | Technology                 |
| --------- | -------------------------- |
| Frontend  | Vite + React + TailwindCSS |
| Backend   | Supabase                   |
| AI Engine | Google Gemini API          |
| IDE       | Google Antigravity         |
| Auth      | Supabase Auth              |
| Database  | Supabase PostgreSQL        |

---

## 4. CORE MODULES

The system will be developed in TWO primary modes:

### A. Admin Mode

### B. User View Mode

Both are connected via Supabase database.

---

# 5. FUNCTIONAL REQUIREMENTS

---

## MODULE 1 – ADMIN AI DASHBOARD

### 5.1 Authentication

* Admin login via Supabase Auth
* Email + password authentication
* Protected routes
* Logout functionality

---

### 5.2 Admin Input Dashboard

Admin must be able to input:

* Total rooms
* Rooms currently booked
* Base price
* Date
* Season type
* Local event impact
* Competitor pricing

---

### 5.3 AI Pricing Engine

The system must:

* Send structured data to Gemini API
* Receive AI recommendation including:

  * Suggested price
  * Price change percentage
  * Reasoning
  * Confidence score
  * Revenue forecast

---

### 5.4 AI Output Display

Dashboard must show:

* Recommended price
* Change indicator
* Explanation panel
* Confidence meter
* Forecasted revenue

---

### 5.5 Admin Actions

Admin can:

* Accept AI price
* Modify price manually
* Override system
* Save final price

---

### 5.6 Analytics Dashboard

System must display:

* Occupancy trends
* Revenue trends
* AI vs manual pricing comparison
* Recent recommendations

---

# MODULE 2 – USER VIEW MODE

---

### 5.7 Public Booking Interface

Customer-facing site must provide:

* List of available rooms
* Dynamically updated prices
* Room details
* Booking functionality

---

### 5.8 Price Transparency

For each room, show:

* Current AI price
* Reason for price variation
* “Dynamic Pricing” badge

---

### 5.9 Booking Flow

User must be able to:

1. Select room
2. Enter details
3. Confirm booking
4. View confirmation

---

### 5.10 Data Sync

User bookings must:

* Be stored in Supabase
* Update admin analytics
* Influence future AI recommendations

---

# 6. DATABASE SCHEMA

---

### Table: rooms

| Field            | Type      |
| ---------------- | --------- |
| id               | uuid      |
| room_type        | text      |
| total_rooms      | int       |
| current_ai_price | float     |
| base_price       | float     |
| available_rooms  | int       |
| last_updated     | timestamp |

---

### Table: bookings

| Field      | Type  |
| ---------- | ----- |
| id         | uuid  |
| user_name  | text  |
| email      | text  |
| room_type  | text  |
| date       | date  |
| price_paid | float |
| status     | text  |

---

# 7. AI ENGINE LOGIC

### Input to Gemini API:

* Occupancy rate
* Season type
* Event impact
* Competitor price
* Base price

### Output Required:

Structured JSON:

```
{
  "suggested_price": "",
  "change_percentage": "",
  "reasoning": "",
  "confidence": "",
  "forecast_revenue": ""
}
```

---

# 8. NON-FUNCTIONAL REQUIREMENTS

* Fully responsive UI
* Fast response time
* Clear error handling
* Secure authentication
* Clean, minimal UX
* Scalable architecture

---

# 9. USER STORIES

---

### Admin Stories

* Admin can log in
* Admin can enter hotel data
* Admin can generate AI price
* Admin can accept or override
* Admin can view analytics

---

### Customer Stories

* User can view rooms
* User can see dynamic prices
* User can book rooms
* User can receive confirmation

---

# 10. DEVELOPMENT ROADMAP

---

### Phase 1 – Setup

* Create Vite project
* Setup Tailwind
* Connect Supabase

---

### Phase 2 – Admin Dashboard

* Build input forms
* Integrate Gemini API
* Display AI results

---

### Phase 3 – User View

* Room listing UI
* Booking flow
* Price sync

---

### Phase 4 – Analytics

* Dashboard charts
* Booking data integration

---

# 11. SUCCESS METRICS

The project will be considered successful if:

* AI generates logical price recommendations
* System shows dynamic pricing
* Admin can override
* User can book rooms
* Data flows between modules correctly

---

# 12. LIMITATIONS (HACKATHON SCOPE)

* No payment gateway
* No real historical data
* Mock analytics acceptable
* Focus on demo functionality

---

# 13. DEPLOYMENT

For hackathon:

* Localhost demo is acceptable
* No production deployment required

---

# 14. FUTURE ENHANCEMENTS

* Real-time competitor scraping
* Machine learning demand models
* Multi-hotel support
* Automated notifications

---

## END OF PRD