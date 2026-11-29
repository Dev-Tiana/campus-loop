# Campus Loop — Complete Page, Component & Route Inventory

> **Scope**: Full audit of the existing Campus Loop application on branch `feature/student-categories-live-base-20261116` (`84b56a7`) prior to the student-first UI/UX redesign.
> **Backend & Infrastructure Preserved**: Supabase project (`Dev-Tiana's Project`), Edge Functions (`campusloop-api`, `campusloop-recovery`), `public.campusloop_state`, `campusloop-media` bucket, `campus_session` auth, Google Sign-In, Lumi (`POST /api/assistant`), Admin (`/admin/*`), PWA (`/sw.js`, `/manifest.webmanifest`), and `scripts/dev-gateway.mjs` (`PREVIEW_WRITE_MODE=auth-only`).

---

## 1. Entry Points, Routing & Layout Shells

### 1.1 Entry Points
- **`index.html`**: Root document (`#root`), `#startup` loading splash, SEO/OpenGraph/JSON-LD metadata (`Campus Loop | Services, Housing & Roommates near DELSU Abraka`), PWA manifest & icons (`/icons/loop-v3-*`), `<noscript>` fallback.
- **`src/main.jsx`**: Primary SPA mount (`createRoot`). Conditionally lazy-loads `./Admin.jsx` when `location.pathname === '/admin'` or starts with `'/admin/'`; otherwise renders `<App />`.
- **`shared/app-routes.js`**: Route parser (`parseAppRoute`), path builder (`appPath`, `authPath`, `welcomePath`, `safeAppPath`), and session redirect resolver (`resolveSessionRoute`).

### 1.2 Route Map
| Route Pattern | Page / Mode | Access | Entry Component(s) |
|---|---|---|---|
| `/` & `/welcome` | Welcome Landing (`?next=`) | Public (anonymous) | `Welcome.jsx`, `Walkthrough.jsx` (`WelcomeWalkthroughs`), `PwaPanel.jsx` |
| `/signin` | Sign In / Recovery (`?role=`, `?next=`, `?recover=1`) | Public | `AccountForm.jsx`, `GoogleSignIn.jsx`, `AccountRecovery.jsx` |
| `/signup/customer` | Customer Sign Up (`?next=`) | Public | `AccountForm.jsx` (`requiredRole='customer'`), `GoogleSignIn.jsx` |
| `/signup/provider` | Provider Sign Up (`?next=`) | Public | `AccountForm.jsx` (`requiredRole='provider'`), `GoogleSignIn.jsx` |
| `/app` | Account Dashboard (`Home`) | Authenticated (`customer` / `provider` / unconfigured) | `AccountDashboard.jsx` |
| `/app/marketplace` | Explore Services | Authenticated | `MarketplaceHero.jsx`, `CompactCategories.jsx`, `CommunityContent.jsx`, `HelpCenter.jsx` (`ExploreHelp`), listing grid, provider banner |
| `/app/housing` | Housing & Roommates (`#roommates`) | Authenticated | Housing hero + filters + listings + `Roommates.jsx` |
| `/app/requests` | Requests List (`Mine` / `Incoming`) | Authenticated | `RequestTracking.jsx` (`RequestList`) |
| `/app/requests/:requestId` | Request Detail (opens `request-detail` modal) | Authenticated | `RequestTracking.jsx` (`RequestDetail`) |
| `/app/requests/:requestId/offers/:offerId` | Offer Detail (focuses offer inside `request-detail`) | Authenticated | `RequestTracking.jsx` (`RequestDetail`), `OfferForm.jsx` (`OfferTerms`) |
| `/app/requests/:requestId/offers/:offerId/chat` | Offer / Booking Chat (opens `chat` modal) | Authenticated | `MessageThread.jsx`, `OfferTerms`, `BookingSummary`, `RideDetails`, `ReportButton` |
| `/app/notifications` | Notifications & Push Settings | Authenticated | `PhoneAlerts.jsx`, `Notifications.jsx` |
| `/app/saved` | Saved Listings | Authenticated | Listing cards grid filtered by `savedListingIds` |
| `/app/appointments` | Appointments & Reminder Settings | Authenticated | `Appointments.jsx` |
| `/app/listings` | My Listings / Manage Businesses & Account Auth Controls | Authenticated | `Manage businesses` (provider) or `Your housing listings` (customer) + `GoogleSignIn` link + Sign out |
| `/app/business/:businessId` | Public/Owner Business Page | Authenticated | `Businesses.jsx` (`BusinessPage`) |
| `/app/guide/:guideId` | Campus Guide (`events`, `hotels`, `groups`, `restaurants`, custom) | Authenticated | `CommunityContent.jsx` (`ContentPlacements`), `CampusGuide.jsx` |
| `/app/request-service` | Deep-link service/food/delivery request (`?listing=`, `?category=`, `?order=`) | Authenticated + role check | Opens `request` / `food-order` / `delivery-request` (or `role-setup` / `switch-account`) |
| `/app/offer-service` | Deep-link offer/business setup | Authenticated + role check | Opens `business-edit` / `edit` (or `role-setup` / `switch-account`) |
| `/admin`, `/admin/setup`, `/admin/login`, `/admin/:slug` | Private Admin Workspace (12 sections) | Admin auth (`AdminApp`) | `Admin.jsx` (`AdminAuthForm`, `AdminPage`) |

### 1.3 Layout Shells Currently in `src/main.jsx`
1. **Public Entry Shell** (`.public-entry`): `PwaPanel` top strip + `Welcome` or `.auth-screen > .auth-card` (`AccountForm` / `AccountRecovery`).
2. **Signed-in Header** (`<header>` / `.cl-app-header`):
   - Left: Mobile Campus Guide drawer toggle (`.guide-menu-toggle`), `<Logo />`, conditional `.cl-header-tagline` ("Campus Services Made Easy"), Campus selector pill (`.campus`).
   - Center (desktop only): Top `<nav>` with only 4 links (`Explore`, `Housing`, `Requests` + incoming badge, `Appointments`). *Missing `Dashboard`/`Home` and `My listings`.*
   - Right: Notifications bell (`.cl-header-notifications` with unread count badge) + Avatar button (`.account` -> opens `edit-profile` modal, not account menu).
3. **Desktop Left Rail (Inconsistent Split)**:
   - On `page === 'Dashboard'`: `.cl-dashboard-shell` renders `.cl-shell-sidebar` (Dashboard, Explore Services, MY BUSINESS: My Listings / Create Listing / Requests & Orders / Notifications, ACCOUNT: My Profile / Help & Support) and hides `.guide-sidebar`.
   - On all other `/app/*` pages: `.cl-unified-shell` (or `.marketplace-layout` on `Housing`, `Guide`, `Business`) renders `GuideSidebar` (Campus Guide links) instead of app navigation!
4. **Mobile Bottom Navigation (`.campus-mobile-tabs`, <=700px; legacy `.mobile-nav` hidden)**:
   - 5 slots: `Home` (`Dashboard`), `Explore` (`Explore`), `My business` (`My listings` for provider) OR `Saved` (`Saved` for customer), `Requests` (`Requests` + incoming badge), `Account` (opens `account-menu` modal instead of a dedicated screen).
5. **Footer**: `<Logo />`, `DELSU Abraka`, `Offer a service` button.

---

## 2. Complete Screen & Modal Inventory

### 2.1 Primary Full-Screen Views
1. **Welcome (`/`, `/welcome`) — `src/Welcome.jsx`**
   - Displays DELSU Abraka badge, hero illustration (`/images/welcome-nigerian-campus.webp` or admin-published media), approved copy (`shared/welcome-copy.js`), 3 value-prop cards, Customer & Provider account creation CTAs (`/signup/customer`, `/signup/provider`), Sign-in link (`/signin`), `WelcomeWalkthroughs` (customer & provider video modals), and `PwaPanel` install callout.
   - *Protected test assertions (`scripts/entry-render.test.jsx`)*: Specific welcome headline, copy strings, 3 route links, 1 `.welcome-photo`, 4 `<img>` elements total, no marketplace cards/categories leaked on Welcome.
2. **Sign In & Sign Up (`/signin`, `/signup/customer`, `/signup/provider`) — `src/AccountForm.jsx`, `src/GoogleSignIn.jsx`**
   - Email/password login or signup (name, campus, email, password), fixed role label on `/signup/:role`, `RoleChoices` if unrouted, Google Identity Services (`GoogleSignIn.jsx`), toggle between signup/signin, link to `?recover=1`.
3. **Account Recovery (`/signin?recover=1`) — `src/AccountRecovery.jsx`**
   - Self-service recovery for Google-only or locked-out accounts: `POST /api/account/google/recovery/preview` (lists matching accounts & roles) -> `POST /api/account/google/recovery/complete` (issues session).
4. **Customer & Provider Dashboard (`/app`) — `src/AccountDashboard.jsx`**
   - Purple gradient welcome banner, optional role setup button (`!user.accountRole`), 4 overview metric cards, 4 quick actions + expandable `View More`/`More Services` drawer, `Meet Lumi` card (triggers `.lumi-launcher?.click()`), Recent Service Requests / Recent Activity list (filters out `Housing` & archived), desktop-only `More options` grid (hidden on <=700px), and desktop right aside (Lumi + Campus Tip).
   - *Note*: `AccountDashboard` is currently stat-card-first for both Customer and Provider; Customer Home lacks a prominent search bar, quick category browser, featured services, and route to Explore/Housing/Announcements.
5. **Explore (`/app/marketplace`) — `src/main.jsx`, `src/MarketplaceHero.jsx`, `src/CompactCategories.jsx`**
   - `MarketplaceHero` ("Explore campus *services.*", Request a service + Offer a service CTAs, `/images/hero.webp`), prominent `.explore-discovery` search input + button, `ContentPlacements` (`placement="main"`), `CompactCategories` (18 Lucide-icon category tiles), `.living-entry` buttons (`Browse housing`, `Find a roommate`), conditional `Food & Cooking` (`Request a cook` / `Order food`) & `Delivery` (`Request delivery`) banners, `ExploreHelp` (3 quick help topic buttons opening `HelpCenter`), `#results` listing grid (`cards()`), and bottom `.provider-banner`.
   - *Gap*: `AccountWalkthrough` exists in `Walkthrough.jsx` but is currently unused in `AccountDashboard`/`main.jsx`.
6. **Housing & Roommates (`/app/housing`) — `src/main.jsx`, `src/Roommates.jsx`**
   - Housing hero (`/images/housing.webp`, "Post a housing request" CTA), "Rooms to explore" filter bar (property type select, keyword/area search, max budget ₦), housing listing cards (with "Watch video" button when `hasVideo`), user's own housing listings management section (`+ Add housing listing`), and `Roommates` section (`#roommates`) with post-a-spot/request modal, gender/campus/area/budget filters, roommate cards, response modal, and private roommate chat threads (`roommateConversations`).
7. **Requests (`/app/requests` & deep links) — `src/RequestTracking.jsx`**
   - Tabs: `My Requests` (`Mine`) and `Incoming Requests` (`Incoming` with badge), `+ New request` CTA, `Clear finished` history button + `Cleared history` toggle (`archivedAt`), `RequestList` cards showing category, service/details, status badge, latest activity timestamp, booking summary preview.
8. **Notifications (`/app/notifications`) — `src/Notifications.jsx`, `src/PhoneAlerts.jsx`**
   - Web Push opt-in/status controls (`PhoneAlerts settings={true}`: `POST /api/push/key`, `POST /api/push/subscription`, `GET /api/push/status`), `All` / `Unread` filter tabs, `Mark all read` (`POST /api/notifications/read-all`), notification cards that mark read & deep-link into the relevant request/offer/chat (`POST /api/notifications/:id/read`).
9. **Appointments (`/app/appointments`) — `src/Appointments.jsx`**
   - Tabs: `Today`, `Upcoming`, `Time to confirm` (filtered by Nigeria time `Africa/Lagos`), appointment rows opening `request-detail`, and `Reminder settings` form (checkboxes for `24 hours`, `2 hours`, `30 minutes` before; `POST /api/appointment-reminders`).
10. **Saved Listings (`/app/saved`) — `src/main.jsx`**
    - Filtered listing grid for `data.savedListingIds` (available listings only).
11. **My Business / My Listings (`/app/listings`) — `src/main.jsx`**
    - Provider view: Owned businesses list (`.business-manager` per business with listing count, areas, `+ Add listing`, `Manage business`, listing management rows with `Edit` & `Pause listing`/`Make available`), Unassigned listings section, empty state (`Create a business`).
    - Customer / non-provider view: Own housing listings + empty state.
    - Both: Google account linking (`<GoogleSignIn link />` if `!user.googleConnected`) and `Sign out` button.
12. **Business Page (`/app/business/:businessId`) — `src/Businesses.jsx` (`BusinessPage`)**
    - Landscape cover photo (`coverPhotoUrl` + click to zoom in `MediaViewer`) or monogram placeholder, business name/category/description/service areas, owner actions (`Edit business`, `Add service`, `Link existing listing`), `View gallery` (`Gallery`), and 3-col grid of services under that business.
13. **Campus Guide (`/app/guide/:guideId`) — `src/CampusGuide.jsx`, `src/CommunityContent.jsx`**
    - `ContentPlacements` (`placement="guide"`), dynamic guide section (`Upcoming events`, `Locate a hotel`, `Join a WhatsApp group`, `Locate a restaurant`, or custom owner sections), approved entry cards with external links (event registration, Google Maps directions, WhatsApp invite, or linked `foodListingId` menu), `ReportButton` (`guide-entry`), and `guideOwnerContactUrl` contact CTA.
14. **Admin Workspace (`/admin/*`) — `src/Admin.jsx`**
    - Separate dark-sidebar desktop/mobile admin shell (`admin.css`).
    - Auth gates: Initial admin setup (`/admin/setup`) or Admin login (`/admin/login`) via `AdminAuthForm`.
    - 12 Admin Views: `Overview`, `Welcome Page` (draft/publish + `WelcomeEditor` live `iframe` preview rendering `Welcome` via `renderToStaticMarkup`!), `Campus Guide` (menu items + entry CRUD/approval), `Categories` (visibility, displayOrder, rename, custom categories), `Listings` (search/hide/unhide), `Reports` (queue + status + moderation actions + listing/roommate/guide actions), `Users` (search, suspend/reinstate), `Announcements` (create/edit/publish/pause/end/delete), `Advertisements` (create/edit/publish/pause/end + impression/click metrics), `Marketplace Activity` (category metrics & median first-reply time), `Activity Log`, `Help Inbox` (user help tickets + admin reply).

### 2.2 Modal / Overlay-Based Screens (Currently Inside `.dialog` in `src/main.jsx` & Child Components)
| Modal Type | Trigger / Route | Component(s) | Function & API Endpoints |
|---|---|---|---|
| `campus` | Header campus pill | Inline in `main.jsx` | Shows active campus (`DELSU Abraka`). |
| `account` | Auth prompt fallback | `AccountForm.jsx` | Navigates to `/signin` or `/signup/:role`. |
| `profile` | Clicking any listing card | `ListingDetails` (`ListingForm.jsx`), `ListingReviews.jsx`, `ReportButton` | Listing full details, cover photo zoom, gallery button, business page link, price/fees breakdown, extras, reviews, save toggle (`POST /api/listings/:id/saved`), Request / Order / Viewing CTA. |
| `request` | Request a service / housing / cooking | `RequestForm` (`main.jsx`), `CookingRequest` (`Commerce.jsx`), `TransportRequest` (`Transport.jsx`), `ServiceLocation.jsx`, `AppointmentPicker.jsx` | Multi-variant request creation (`POST /api/requests`). |
| `food-order` | Ordering from a food menu listing | `FoodOrderForm` (`Commerce.jsx`) | Quantity, fulfilment (`Seller delivery` / `Pickup`), drop-off point/area, total (`POST /api/requests`). |
| `delivery-request` | Delivery category or "Book delivery" from food order | `DeliveryRequest` (`Commerce.jsx`) | Item, pickup & drop-off points/areas, budget, optional link to food order (`POST /api/requests`). |
| `business-edit` | Create / edit business | `BusinessForm` (`Businesses.jsx`), `CoverPhotoInput` (`MediaViewer.jsx`) | Step 1 of 2 creation flow or edit existing business (`POST /api/businesses`, `POST /api/photos`). |
| `link-listing` | Link unassigned listing to business | `LinkListingForm` (`Businesses.jsx`) | Assigns unassigned service to business (`POST /api/listings`). |
| `edit` | Add / edit listing | `EditForm` (`ListingForm.jsx`), `ExtrasEditor.jsx`, `Gallery.jsx` (`GalleryEditor`), `CoverPhotoInput`, `LocationField` | Step 2 of 2 or edit listing, inline **Lumi AI draft** (`POST /api/assistant`, `mode: 'listing_draft'`), mandatory preview + `reviewServiceListing` split-service warning (`POST /api/listings`). |
| `service-published` | After first service saved | Inline in `main.jsx` | Success confirmation with "View listing" & "Add another service". |
| `request-detail` | Clicking a request or `/app/requests/:id` | `RequestDetail` (`RequestTracking.jsx`), `OfferTerms`, `BookingSummary`, `BookingActions.jsx`, `FoodOrderSummary`, `DeliverySummary`, `RideDetails` | Full request lifecycle: offers list, provider Accept/Decline/Quote, customer Confirm/Decline offer, Food order accept/decline, Delivery cross-booking, Reschedule/Cancel/Address share (`BookingActions`), Mark Completed, Leave Review (`POST /api/requests/:id/*`). |
| `quote` | Provider "Send a quote" / "Edit offer" | `OfferForm.jsx`, `AppointmentPicker.jsx` | Line items, inclusions, extras, ingredients, price, appointment time (`POST /api/requests/:id/offer`). |
| `chat` | "Open chat" or `/app/requests/:id/offers/:id/chat` | `MessageThread.jsx`, `OfferTerms`, `BookingSummary`, `RideDetails`, `ReportButton` | Live conversation (`POST /api/requests/:id/offers/:id/message`), inline Confirm Booking CTA, report conversation. |
| `edit-profile` | Header avatar / Account menu | `ProfilePhoto.jsx` | Client-side photo resize (`photos.js`) + upload/remove (`POST /api/profile-photo`). |
| `help-center` | Explore help cards / Dashboard / Sidebar / Account menu | `HelpCenter.jsx` | Interactive FAQ answers + submit support ticket (`POST /api/help-tickets`) + past tickets with admin replies. |
| `account-menu` | Mobile bottom nav `Account` tab | Inline in `main.jsx` | Avatar, name, role badge, list of links to Settings, Help, Appointments, Edit profile, Switch account, Saved, Notifications, Dashboard, My listings, Role setup, Sign out. |
| `account-settings` | From `account-menu` | Inline in `main.jsx` | Links to Profile photo, Notifications, Account access, Help & support. |
| `account-switcher` | From `account-menu` / `account-settings` / `switch-account` | `AccountSwitcher.jsx` | Switch between linked Customer/Provider accounts (`POST /api/account/switch`), link existing (`account/link`, `account/link-google`), or create linked account (`account/create-linked`). |
| `switch-account` | Role-gated action from wrong account | Inline in `main.jsx` | Explains role separation and routes to `account-switcher`. |
| `role-setup` | First login without role / legacy mixed account | `AccountRoleSetup.jsx` | Choose role (`POST /api/account/role`) or split legacy mixed account (`POST /api/account/split`). |
| `authPrompt` | Overlay when auth triggered mid-draft | `AccountForm.jsx` | Sign in without losing underlying modal state. |
| `Roommates` modal | Inside `Roommates.jsx` | `Roommates.jsx` | Local modal for Create roommate post (`POST /api/roommates`), Respond (`POST /api/roommates/:id/respond`), and Roommate chat (`POST /api/roommates/:id/conversations/:cid/message`). |
| `ReportButton` modal | Inside `CommunityContent.jsx` | `ReportButton` | Report listing, roommate post, guide entry, or conversation (`POST /api/reports`). |
| `Gallery` overlay | Gallery button on listing/business or "Watch video" | `Gallery.jsx` | Fullscreen media carousel (images + MP4/WebM video + zoom trigger). |
| `MediaViewer` overlay | Clicking cover photo or zoom in Gallery | `MediaViewer.jsx` | High-res zoom (100%–400%) & pan viewer. |
| `ProviderSetupAssistant` (Lumi) | Floating `.lumi-launcher` button or Dashboard `Chat with Lumi` | `ProviderSetupAssistant.jsx` | Provider-only 4-step wizard + listing audit (`reviewServiceListing`) + AI Q&A (`POST /api/assistant` with offline fallback `answerProviderQuestion`). |
| `Walkthrough` dialog | Welcome page video cards | `Walkthrough.jsx` | Native `<dialog>` playing `/walkthroughs/customer-music.mp4` and `/walkthroughs/provider-music.mp4`. |

---

## 3. Shared Component & Visual Audit Findings

### 3.1 CSS & Visual Language Fragmentation
1. **Conflicting Palettes & Stylesheets**:
   - `src/style.css` starts with a warm cream/terracotta palette (`#fbf9f5`, `#933813`, `#26271f`), then appends three override layers at the bottom (`/* Campus Loop approved purple visual direction */`, `/* Approved visual system... */`, `/* Shared student workspace styling... */`) that re-theme `:root` to purple (`#7026bf` / `#401184` / `#fcfaff`), creating cascading specificity collisions and inconsistent surfaces across screens.
   - Supporting CSS files (`appointments.css`, `help-center.css`, `install-app.css`, `profile-photo.css`, `walkthrough.css`, `account-recovery.css`) still hardcode legacy cream/terracotta colors (`#fffaf4`, `#f6dfcb`, `#a84420`, `#923918`, `#8c3e24`, `#eaded2`), making Appointments, Help Center, Install Callout, Avatars, Walkthroughs, and Account Recovery look like a different app from the Dashboard.
   - `index.html` startup splash still uses `#fbf9f5` background, `#29291f` badge, and `#ff713c` orange spinner instead of the Campus Loop purple/yellow/navy identity.
   - `ProviderSetupAssistant.jsx` and `ListingForm.jsx` contain hardcoded inline styles (`background: '#fff'`, `#fff4dc`, `#ddd`, inline flex/padding) outside the design system.
2. **Duplicate / Inconsistent Shells on Signed-In Pages**:
   - **Desktop**: `Dashboard` uses `.cl-dashboard-shell` + `.cl-shell-sidebar` (app navigation), whereas `Explore`, `Housing`, `Requests`, `Appointments`, `Notifications`, `Saved`, `My listings`, `Business`, and `Guide` replace the left rail with `GuideSidebar` (Campus Guide links) while showing a 4-item top `<nav>` (`Explore`, `Housing`, `Requests`, `Appointments`) that omits `Home` and `My Business`.
   - **Mobile Bottom Nav**: Slot 3 swaps between `My business` (provider) and `Saved` (customer), and Slot 5 (`Account`) opens a plain modal list instead of an Account screen. Moreover, `footer` + `.lumi-launcher` + `.campus-mobile-tabs` stack awkwardly near the bottom on mobile (`footer` needs `padding-bottom: 95px` hacks).
3. **Overuse of Generic `.dialog` Modals for Primary Workflows**:
   - Service detail (`profile`), Request detail (`request-detail`), Messaging (`chat`), Listing creation (`edit`), Quote form (`quote`), Help Center, and Account Menu all share a single 510px `.dialog` container. On mobile this becomes a cramped bottom-aligned card with nested scroll areas (`messages` capped at `250px` height inside a scrollable dialog) instead of spacious, dedicated detail/chat/account views.
4. **Customer Home vs. Provider Home**:
   - `AccountDashboard.jsx` forces Customers into an admin-like 4-stat KPI grid (`Open Requests`, `With Offers`, `Bookings`, `Saved Listings`) instead of answering *"How quickly can a student find what they need?"* (prominent service search, category shortcuts, featured services, announcements, recent requests, route to Explore/Housing).
   - `Notifications` (`PhoneAlerts`), `Announcements`, and `PwaPanel` are suppressed on `Dashboard` (`page !== 'Dashboard'`), hiding campus announcements from the Home screen.
5. **Typography, Hierarchy & Card Sizing**:
   - Legacy hero headings use `clamp(58px, 7.1vw, 104px)` / `clamp(42px, 10vw, 70px)` on `Explore` and `Housing`, consuming huge vertical viewport height before students ever reach search or listings.
   - Listing cards (`.listing`) lack visual polish: `aspect-ratio: 16/9` with `object-fit: contain` on `#f1e9df` beige letterbox bars leaves uneven framing, small muted metadata, and sparse hierarchy.
6. **Build & Test Dependencies to Respect (`scripts/entry-render.test.jsx`)**:
   - Automated SSR tests in `scripts/entry-render.test.jsx` assert exact copy, routes, ARIA attributes, CSS classes (`.welcome-photo`, `.hero-line`, `.business-cover`, `.booking-summary`, `.admin-form-grid`, etc.), and markup structures across `Welcome`, `AccountForm`, `MarketplaceHero`, `CompactCategories`, `AccountSwitcher`, `CampusGuide`, `Commerce`, `ListingForm`, `Admin`, `ReportButton`, `AccountDashboard`, `Businesses`, `RequestDetail`, and `ServiceLocation`.
   - `Admin.jsx` (`WelcomeEditor`) renders `<Welcome />` inside an `<iframe>` using stylesheets extracted from `document.querySelectorAll('link[rel="stylesheet"]')` / Vite CSS bundles.

---

## 4. Protected API Endpoints & Integrations Inventory

All backend routes below are served via Supabase Edge Functions (`campusloop-api` / `campusloop-recovery`) and `/api/assistant` (local Express / Vercel serverless), proxied in preview by `scripts/dev-gateway.mjs`:

- **Session & Config**: `GET /api/state`, `GET /api/config`, `POST /api/app-installs`
- **Auth & Account Lifecycle**: `POST /api/account/signup`, `POST /api/account/login`, `POST /api/account/logout`, `POST /api/account/google`, `POST /api/account/role`, `POST /api/account/split`, `POST /api/account/switch`, `POST /api/account/link`, `POST /api/account/create-linked`, `POST /api/account/link-google`, `POST /api/account/google/recovery/preview`, `POST /api/account/google/recovery/complete`, `POST /api/profile-photo`
- **Businesses & Listings**: `POST /api/businesses`, `POST /api/listings`, `POST /api/listings/:id/availability`, `POST /api/listings/:id/saved`, `GET /api/listings/:id/reviews`
- **Requests, Offers, Bookings & Chat**: `POST /api/requests`, `POST /api/requests/:id/seen`, `POST /api/requests/:id/archive`, `POST /api/requests/history/clear` (`request-history/clear`), `POST /api/requests/:id/offer`, `POST /api/requests/:id/dismiss`, `POST /api/requests/:id/cancel`, `POST /api/requests/:id/resend`, `POST /api/requests/:id/order-response`, `POST /api/requests/:id/offers/:offerId/confirm`, `POST /api/requests/:id/offers/:offerId/message`, `POST /api/requests/:id/reschedule` / booking actions, `POST /api/requests/:id/complete`, `POST /api/requests/:id/review`
- **Housing & Roommates**: `POST /api/roommates`, `POST /api/roommates/:id/respond`, `POST /api/roommates/:id/conversations/:cid/message`
- **Notifications, Reminders & Push**: `POST /api/notifications/:id/read`, `POST /api/notifications/read-all`, `POST /api/appointment-reminders`, `GET /api/push/status`, `POST /api/push/key`, `POST /api/push/subscription`
- **Media & Public Assets**: `POST /api/photos`, `GET /api/photos/:id`, `GET /api/public/media/:id`, `POST /api/gallery-videos/upload-url`, `POST /api/gallery-videos/complete`
- **Community, Help & Ads**: `POST /api/reports`, `POST /api/help-tickets`, `GET /api/help-tickets`, `POST /api/ads/:id/event`
- **Lumi AI**: `POST /api/assistant` (both floating assistant and `ListingForm` `mode: 'listing_draft'`)
- **Admin**: `/api/admin/*` (`setup`, `login`, `logout`, `state`, `welcome`, `guide/*`, `categories`, `listings/*`, `reports/*`, `users/*`, `announcements/*`, `ads/*`, `help-tickets/*`)
