# Marketing Implementation Plan — Neighborhood Listing Platform

**Live Platform:** https://neighborhood-listing-platform-lac.vercel.app/
**Repository:** https://github.com/EpicSpartan390/neighborhood-listing-platform
**Launch Market:** Greater Los Angeles (Pasadena, Downtown Los Angeles, and Long Beach)

## Phase 1: Value Proposition & Packaging

Sponsors and real estate agents have different goals: lenders and home-service providers want qualified financing leads from active buyers, while realtors want prominent single-agent listing exposure without portal clutter or resold leads.

### Target Audiences
- **Sponsors (Mortgage Brokers, Title Companies, Insurers):** High-intent home shoppers actively filtering listings by price, bedrooms, bathrooms, and property type, with exclusive category share-of-voice.
- **Realtors (Listing Agents, Buyer Brokers, Boutique Brokerages):** Prominent listing placement with direct lead routing and no competing agent referral forms.

### 1. Sponsorship Tiers
| Tier | Placement & Deliverables | Price |
| :--- | :--- | :--- |
| **Header Showcase Sponsor** | Persistent `SponsorBanner` directly beneath search filters. Includes logo, 60-character headline offer, and direct external CTA routing. | $350–$650/month per target zip code/county |
| **Property Detail Exclusive** | Sole financing/insurance banner displayed inside individual property views. | $200–$400/month |
| **Newsletter / Update Inclusion** | Featured placement in bi-weekly email roundups sent to registered property-search users. | $150/blast |

### 2. Realtor Partner Tiers
| Tier | Placement & Deliverables | Price |
| :--- | :--- | :--- |
| **Featured Property Spot** | Guaranteed top-three placement on the results grid with an eye-level "Featured" badge. | $75–$120/listing/month |
| **Agent Profile & Direct Contact** | Direct "Schedule Tour" or "Message Agent" modal replacing generic portal lead-routing forms (leads route directly to the listing agent instead of being resold). | $150/month flat seat |

## Phase 2: Lead Sourcing & Pipeline Construction

**Target Pipeline:** 100 high-probability prospects in the launch market:
- **50 Local Realtors:** Solo producing agents and independent boutique brokerages with 5+ active listings in Pasadena, Downtown Los Angeles, and Long Beach (sourced from MLS/association rosters).
- **50 Mortgage Brokers & Home Service Providers:** Branch Managers and Senior Loan Officers at regional mortgage banks (e.g., Guild Mortgage, Movement Mortgage, CrossCountry) plus title and inspection firms sourced via NMLS Consumer Access, LinkedIn, local REIAs, and chamber directories.

### CRM Tracking Schema (`docs/prospect-research.csv`)
Columns: `Company / Name`, `Category`, `Direct Email`, `Phone`, `Target Neighborhood`, `Status`, `Outreach Stage`

| Company / Name | Category | Direct Email | Phone | Target Neighborhood | Status | Outreach Stage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| John Miller | Realtor (Boutique) | jmiller@example-realty.com | (555) 012-3456 | Pasadena / Altadena | Prospect | Cold Email 1 |
| Apex Lending Group | Mortgage Originator | leads@apexlending.example.com | (555) 019-8765 | County-wide | In Review | Demo Scheduled |

## Phase 3: Outbound Outreach Sequences

### Sequence A: Local Mortgage Brokers / Sponsors (3-Touch)

**Touch 1: Cold Email (Day 1)**
- **Subject:** Sponsorship opening on Greater LA real estate listings
- **Body:**
  > Hi [First Name],
  >
  > We recently launched Neighborhood Listing Platform, a clean, high-speed property search site focused specifically on buyers in Pasadena, Downtown LA, and Long Beach.
  >
  > Unlike large national portals that pack pages with distracting banner networks, we feature only one exclusive sponsor per category. When active buyers run search filters for local properties, our SponsorBanner puts your custom lending rates or approval offer directly in front of them.
  >
  > We have 2 founding partner spots available for next month. Do you have 5 minutes this Thursday afternoon to see the placement live?
  >
  > Best,
  > [Your Name]
  > https://neighborhood-listing-platform-lac.vercel.app/

**Touch 2: Value Demonstration (Day 4)**
- **Subject:** Re: Sponsorship opening on Greater LA listings
- **Body:**
  > Hi [First Name],
  >
  > Following up on this with a quick look: I created a mock preview of how [Company Name]'s pre-approval callout looks directly underneath the active search filters for [Neighborhood Name]: https://neighborhood-listing-platform-lac.vercel.app/
  >
  > Let me know if you'd like to claim this territory before we open it to other lenders in [City].

**Touch 3: Final Break-Up Call (Day 8)**
- **Subject:** Closing partner allocations for [Target City]
- **Body:**
  > Hi [First Name],
  >
  > Closing out our founding sponsor roster for next month by end of day Friday. If you're open to securing exclusive placement for your loan officers, let me know today. If not, no worries at all—I'll keep you posted down the line.

### Sequence B: Listing Realtors (2-Touch)

**Touch 1: Direct Recognition (Day 1)**
- **Subject:** Featuring your listing at [Street Address]
- **Body:**
  > Hi [First Name],
  >
  > Saw your active listing at [Street Address]—clean presentation on that property.
  >
  > We run Neighborhood Listing Platform, a dedicated property engine for Greater LA buyers. We are offering verified local agents a featured card in our primary results grid for 30 days at no cost.
  >
  > Key difference from Zillow/Redfin: every inquiry on your card routes directly to your cell/email, with zero lead-poaching or competing agent forms.
  >
  > Can I add [Street Address] to this week's featured row? Just reply "yes" and I'll have it live this afternoon.

**Touch 2: Analytics / Proof (Day 5)**
- **Subject:** Traffic update for [Street Address]
- **Body:**
  > Hi [First Name],
  >
  > Quick update: your listing card is currently live and receiving direct buyer clicks here: https://neighborhood-listing-platform-lac.vercel.app/
  >
  > I'd love to walk you through our monthly agent partner profile so all your future listings get automatic priority sorting and direct lead routing. Free for a brief call tomorrow at 10 AM?

## Phase 4: Pitching, Demonstration & Closing

### 10-Minute Screen-Share Playbook
1. **Minutes 1–2 (Acknowledge the Problem):** Point out how national aggregators bury listings behind third-party agent referral programs and slow page-load times full of layout shifts.
2. **Minutes 3–5 (Show the Live Platform):** Demonstrate `https://neighborhood-listing-platform-lac.vercel.app/`, highlighting the clean card layout, high-contrast mobile view, sub-second filtering, and distinct sponsor callout.
3. **Minutes 6–8 (Deliver the Exclusivity Offer):** Explain that each market category has a hard cap on sponsors to protect ad viewability and click-through rates.
4. **Minutes 9–10 (Lock in the Start Date):** Offer a low-risk trial (e.g., 50% discount on Month 1 with no long-term contract lock-in).

### Onboarding Checklist
1. Send a Stripe Payment Link with auto-renewing monthly subscription billing.
2. Collect branding assets: square SVG/PNG logo (minimum 200x200px), headline copy (max 65 characters), and UTM-tagged target URL.
3. Insert the sponsor record into the Supabase database or internal admin endpoint.
4. Send a confirmation email with a screenshot and live URL link demonstrating the placement.

## Phase 5: Retention, Reporting & Referrals

1. **Automated First-of-Month Analytics Reports:**
   - Total page impressions on views containing the partner's `SponsorBanner` or `PropertyCard`.
   - Total unique outbound link clicks.
   - Calculated **Effective Cost Per Click (eCPC)** compared against standard Google/Facebook real estate ad benchmarks ($2.50–$4.50 CPC).
2. **Quarterly Review Call:** Review performance metrics and refresh banner copy/promotions seasonally (e.g., "Spring Rate Locks" to "Fall Refinance Specials").
3. **Realtor-to-Lender Flywheel:** Ask onboarded realtors: *"Which preferred lender do you trust most for fast closes?"* Use that referral to reach out to the loan officer: *"[Realtor Name] suggested we reach out about featuring your mortgage team alongside their listings."*
