# Waypoint Web App Transformation Plan

## Architecture Overview

**Frontend**: React + Vite → GitHub Pages  
**Backend**: Supabase (Auth + PostgreSQL + Storage)  
**Styling**: CSS Modules + Shared Design System  
**State**: Zustand (lightweight, better than Context for this scale)  
**Routing**: React Router v6  
**Animations**: Framer Motion  
**i18n**: react-i18next (English, Japanese, Traditional Chinese)  
**Icons**: Phosphor Icons (https://phosphoricons.com)  
**Design Approach**: Mobile-first, no emojis, no system UI elements  

---

## Detailed Implementation Plan

### **Phase 1: Foundation & Tooling**

**Progress Tag:** `IMPROVED`

**Status (2026-03-29 11:00 UTC+08): Substantially complete**
- ✅ Core React + Vite app fully functional with TypeScript
- ✅ React Router v6 routing structure implemented
- ✅ Phosphor Icons integrated and in use
- ✅ Build pipeline stable and tested (`npm run build`)
- ✅ Component structure established (ui/, features/, pages/)
- ✅ `src/styles/tokens.css`, `themes.css`, `animations.css` created
- ⚠️ Still pending: Zustand store scaffolding, i18n setup, CI/CD workflow

#### 1.1 Project Structure
```
waypoint/
├── public/
│   ├── locales/           # i18n translation files
│   │   ├── en/
│   │   ├── ja/
│   │   └── zh-TW/
│   └── airline-logos/     # Airline logo assets
│       ├── flightaware/   # 1,424 airline logos (ICAO codes)
│       ├── radarbox/      # 812 airline logos (backup)
│       ├── logo_colors.json  # Brand colors by ICAO code
│       └── logo_sets.json    # Logo availability metadata
├── src/
│   ├── assets/            # Images, fonts
│   ├── components/        # Shared components
│   │   ├── ui/           # Primitive components
│   │   ├── layout/       # Layout components
│   │   └── features/     # Feature-specific components
│   ├── pages/            # Route pages
│   ├── styles/           # Shared styles
│   │   ├── tokens.css    # Design tokens
│   │   ├── themes.css    # Theme definitions
│   │   └── animations.css # Reusable animations
│   ├── lib/               # Utilities
│   │   ├── supabase.ts    # Supabase client
│   │   ├── i18n.ts       # i18n config
│   │   ├── airlineLogos.ts  # Airline logo utilities (ICAO lookup, colors)
│   │   └── animations.ts # Animation variants
│   ├── hooks/            # Custom React hooks
│   ├── store/            # Zustand stores
│   ├── types/            # TypeScript types
│   └── App.tsx
├── supabase/
│   ├── migrations/       # Database migrations
│   └── seed.sql          # Sample data
└── .github/
    └── workflows/
        └── deploy.yml    # GitHub Actions CI/CD
```

#### 1.2 Dependencies
```json
{
  "dependencies": {
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^6.x",
    "@supabase/supabase-js": "^2.x",
    "zustand": "^4.x",
    "framer-motion": "^11.x",
    "react-i18next": "^14.x",
    "i18next": "^23.x",
    "date-fns": "^3.x",
    "@phosphor-icons/react": "^2.x",
    "react-markdown": "^9.x",
    "remark-gfm": "^4.x",
    "nanoid": "^5.x"
  },
  "devDependencies": {
    "vite": "^5.x",
    "typescript": "^5.x",
    "@types/react": "^18.x",
    "gh-pages": "^6.x"
  }
}
```

---

### **Phase 2: Design System**

**Progress Tag:** `COMPLETE`

**Status (2026-04-19 14:20 UTC+08): Complete with recent visual polish**
- ✅ Design tokens actively used (`var(--font-serif)`, semantic colors, spacing/radius patterns)
- ✅ Consistent visual language across all pages (Trips, TripDetail, Daily, Todo)
- ✅ Glass morphism effects, gradients, backdrop blur implemented
- ✅ Responsive layouts (mobile-first → tablet → desktop)
- ✅ Unified padding system (40px top, 24px sides on desktop)
- ✅ Smooth scroll fade effects using CSS mask-image (30px gradient)
- ✅ Max-width constraints (640px for cards, 1400px for pages)
- ✅ Centralized `tokens.css`, `themes.css`, `animations.css` created and populated
- ✅ **Shared background system**: Landing page background baseline applied to trips, accounts, and all subpages (Trips, TripOverview, TripDetail, Itinerary, Todo, NewTrip, TripSettings, EditTrip, Profile)
- ✅ **Avatar with initials fallback**: Profile and header avatars support uploaded images with serif initials fallback in glass-circle design
- ✅ **Profile text styling**: Display name uses serif font with orange color (#FF9900)

#### 2.1 Design Tokens (`src/styles/tokens.css`)
Extract all CSS variables into a centralized token system:
```css
:root {
  /* Colors - Semantic */
  --color-bg-primary: #0F0F0F;
  --color-bg-secondary: #1C1C1E;
  --color-text-primary: #F5F5F7;
  --color-text-secondary: #8E8E93;
  --color-accent-primary: #006AFF;
  
  /* Typography */
  --font-serif: 'DM Serif Display', serif;
  --font-sans: 'Avenir Next', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --text-xs: 10px;
  --text-sm: 12px;
  --text-base: 14px;
  --text-lg: 16px;
  --text-xl: 18px;
  --text-2xl: 24px;
  --text-3xl: 32px;
  --text-4xl: 40px;
  --text-hero: 56px;
  
  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  
  /* Radius */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --radius-pill: 100px;
  
  /* Transitions */
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-base: 300ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-smooth: 500ms cubic-bezier(0.19, 1, 0.22, 1);
}
```

#### 2.2 Theme System (`src/styles/themes.css`)
Support light/dark themes + custom themes:
```css
[data-theme="dark"] {
  --color-bg-primary: #0F0F0F;
  --color-bg-secondary: #1C1C1E;
  --color-text-primary: #F5F5F7;
  /* ... */
}

[data-theme="light"] {
  --color-bg-primary: #FFFFFF;
  --color-bg-secondary: #F5F5F7;
  --color-text-primary: #1C1C1E;
  /* ... */
}

[data-theme="autumn"] {
  --color-accent-primary: #D97706;
  /* Seasonal theme variant */
}
```

#### 2.3 Animation Library (`src/styles/animations.css`)
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.animate-fade-in { animation: fadeIn var(--transition-base); }
.animate-slide-up { animation: slideUp var(--transition-smooth); }
```

---

### **Phase 3: Shared Component Library**

**Progress Tag:** `COMPLETE`

**Status (2026-04-19 14:20 UTC+08): Complete implementation with UX improvements**
- ✅ **FlightCard** component with airline branding and multi-leg support (compact layout, enlarged airplane icon)
- ✅ **Footer** component integrated across all pages
- ✅ Basic card structures (flight, accommodation, itinerary, todo)
- ✅ Interactive checkboxes with visual states
- ✅ Tab navigation system with active states
- ✅ Date selector with active (orange) / displayed (darker orange) states, responsive multi-day display
- ✅ **Button** - Primary, secondary, ghost variants
- ✅ **IconButton** - Circular icon-only buttons
- ✅ **Input** - Text input with label and error states
- ✅ **Badge** - Status badges with variants
- ✅ **Avatar** - User profile image with fallback (initials/icon)
- ✅ **MarkdownPreview** - Rendered markdown display
- ✅ **FileUpload** - Drag-and-drop file upload
- ✅ **Card** - Base card component
- ✅ **AirlineLogo** - Circular airline logos with brand colors
- ✅ **ConfirmDialog** - Reusable confirmation modal
- ✅ **DropdownMenu** - Context menu with icon items
- ✅ **Accordion** - Collapsible content sections
- ✅ **ItineraryItemModal** - Add/edit itinerary items
- ✅ **Menu dismissal behavior**: True outside-click dismissal and Escape key dismissal for dots menus on TripOverview, TripDetail, Itinerary, and Todo pages using menu wrapper refs and event listeners
- ✅ **Profile layout improvements**: Edit button moved to bottom action slot, duplicate back button removed, header back button navigates contextually (Edit → Profile → Account → /trips)
- ⚠️ Note: Generic BottomSheet component exists but Trips page has custom implementation

#### 3.1 Primitive UI Components
- **`Button`**: Primary, secondary, ghost variants with loading states
- **`IconButton`**: Circular icon-only buttons using Phosphor Icons (back, menu, etc.)
- **`Card`**: Base card with variants (flight, hotel, itinerary, todo)
- **`Input`**: Text input with label, error states
- **`Checkbox`**: Animated checkbox for todos (using Phosphor Icons)
- **`Tabs`**: Animated tab switcher with active indicator
- **`Badge`**: Status badges (confirmed, pending, etc.)
- **`Avatar`**: User profile image with fallback
- **`MarkdownPreview`**: Rendered markdown display component
- **`FileUpload`**: Drag-and-drop or click to upload .md files

#### 3.2 Layout Components
- **`Header`**: Sticky header with nav, title, tabs
- **`BottomSheet`**: Mobile bottom sheet with drag-to-open + markdown upload/paste/preview functionality
- **`Timeline`**: Vertical timeline for itinerary
- **`DatePicker`**: Horizontal scrolling date selector
- **`ProgressBar`**: Animated progress indicator

#### 3.3 Feature Components
- **`FlightCard`**: Flight route visualization with airline branding
  - Circular airline logo (FlightAware source) before airline name
  - Brand colors from `logo_colors.json` for theming
  - Multi-leg flight support with multiple logos
  - Transfer/layover indicators
- **`HotelCard`**: Accommodation details
- **`ItineraryCard`**: Timeline event card with comment thread
- **`TodoItem`**: Interactive todo with checkbox
- **`TripCard`**: Trip summary card for listing
- **`CommentThread`**: Collapsible comment list with add/edit/delete
- **`AssignTravelerModal`**: Assign travelers from MD to registered users
- **`MarkdownTemplateGenerator`**: Generate and download blank MD template
- **`VisitorPinDisplay`**: PIN display with copy/regenerate buttons
- **`PinInput`**: 4-digit PIN entry component
- **`InvitationCodeCard`**: Display invitation code details
- **`UserSearchSelect`**: Autocomplete user search for sharing
- **`AirlineLogo`**: Reusable circular airline logo component with fallback

---

### **Phase 4: Framer Motion Integration**

**Progress Tag:** `PARTIAL`

**Status (2026-03-29 11:00 UTC+08): CSS-first implementation complete, Framer Motion not adopted**
- ✅ Implemented practical animation behavior using CSS transitions/keyframes:
  - Hero image transition choreography (Trips page auto-cycling backgrounds)
  - Content fade timing and sequence
  - Bottom-sheet prompt/bounce interactions with pointer drag
  - Landing/Auth fade transitions
  - `src/styles/animations.css` with reusable utility classes (fadeIn, slideUp, slideDown, scaleIn, pulse, spin)
- ❌ Framer Motion not installed or used. CSS animations sufficient for current needs.
- ⚠️ Decision point: Adopt Framer Motion for page transitions and spring physics, or continue CSS-only?

#### 4.1 Page Transitions
```typescript
// src/lib/animations.ts
export const pageVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 }
};

export const staggerChildren = {
  animate: { transition: { staggerChildren: 0.1 } }
};
```

#### 4.2 Micro-interactions
- **Tab switch**: Sliding indicator animation
- **Checkbox toggle**: Scale + checkmark draw animation
- **Card hover**: Lift effect with shadow
- **Bottom sheet**: Spring physics drag
- **Progress bar**: Smooth width transition
- **List items**: Stagger fade-in on mount
- **Button press**: Scale down on tap

---

### **Phase 5: i18n Setup**

**Progress Tag:** `NOT_STARTED`

#### 5.1 Translation Structure
```
public/locales/
├── en/
│   ├── common.json      # Shared strings
│   ├── landing.json     # Landing page
│   ├── overview.json    # Overview page
│   ├── itinerary.json   # Itinerary page
│   └── todo.json        # Todo page
├── ja/
│   └── (same structure)
└── zh-TW/
    └── (same structure)
```

#### 5.2 Key Translation Areas
- Navigation labels (Overview, Itinerary, To-Do)
- Form labels (Destination, Check In, Check Out)
- Status badges (Confirmed, Pending, Check-in Tomorrow)
- Action buttons (Start Exploring, Generate Path, Add new item, Upload Markdown, Paste Markdown)
- Date/time formatting (locale-aware with date-fns)
- Support for English, Japanese (ja), and Traditional Chinese (zh-TW)

---

### **Phase 6: Supabase Integration**

**Progress Tag:** `ADVANCED`

**Status (2026-04-19 14:20 UTC+08): Complete implementation with media upload flows**
- ✅ Supabase project created and configured
- ✅ Database schema migrated with all tables
- ✅ Row Level Security (RLS) policies applied
- ✅ Storage buckets created (`trips`, `avatars`)
- ✅ Auth configuration (email/password, OAuth providers)
- ✅ Realtime subscriptions enabled
- ✅ `supabase-js` client initialized in `src/lib/supabase.ts`
- ✅ All CRUD operations implemented via `useTrips`, `useItinerary`, `useAuth` hooks
- ✅ Flight, accommodation, and booking data persisted to Supabase
- ✅ Trip metadata (destination, dates, notes) persisted
- ✅ **Trip cover upload/remove flow**: Validated image type/size (JPEG/PNG, max 5MB), centered square crop before upload, stored in `trips` bucket, metadata persisted to `trips.cover_image_url`
- ✅ **Profile avatar upload flow**: Validated image type/size, centered square crop, stored in `avatars` bucket with user-id path, metadata persisted to `profiles.avatar_url`
- ✅ **Shared visual utilities**: `src/lib/visuals.ts` provides landing/trip background helpers, image validation, center cropping, and initials extraction
- ✅ Role management (make/remove admin)
- ✅ Trips page connected to database via useTrips hook
- ✅ Authentication hooks: useAuth, useUserRole, useInvitationCodes
- ✅ Data hooks: useTrips (with CRUD + createTripFromMarkdown), useItinerary (CRUD)
- ✅ RLS policies fixed: separate SELECT/INSERT/UPDATE/DELETE policies with proper WITH CHECK for INSERT (migration 005)
- ✅ Race condition in useUserRole fixed for proper admin access
- ✅ Markdown parser date extraction bug fixed (was sending "Day 1 (2026-04-01)" instead of "2026-04-01")
- ✅ Batch insertion for itinerary items (batches of 10) to avoid timeout
- ⚠️ Missing hooks: useTodos (todo toggle is local-only, not persisted to Supabase), useComments, useTripShares, useVisitorSession, useMarkdownExport

#### 6.1 Database Schema
```sql
-- Users (handled by Supabase Auth)

-- User Profiles (extends Supabase Auth)
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'user', -- 'admin', 'user'
  invitation_code TEXT UNIQUE,       -- Code used to sign up (for tracking)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invitation Codes
CREATE TABLE invitation_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  created_by UUID REFERENCES auth.users,
  max_uses INT DEFAULT 1,
  current_uses INT DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trips
CREATE TABLE trips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users NOT NULL,  -- Trip creator/owner
  title TEXT NOT NULL,
  destinations TEXT[] NOT NULL,    -- Multi-city support: ['Tokyo', 'Osaka', 'Kyoto']
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  cover_image_url TEXT,
  markdown_source TEXT NOT NULL,   -- Source of truth - all edits via MD
  markdown_hash TEXT,              -- Hash to detect external changes
  travelers JSONB,                 -- [{name: 'Seven Lin', email: 'seven@example.com', user_id: UUID}]
  visitor_pin TEXT,                -- 4-digit PIN for visitor access
  is_public BOOLEAN DEFAULT FALSE,
  last_synced_at TIMESTAMPTZ,      -- Last time MD was regenerated from DB
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trip Shares (user-to-user sharing via traveler assignment)
CREATE TABLE trip_shares (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  shared_by UUID REFERENCES auth.users NOT NULL,     -- Trip owner
  shared_with UUID REFERENCES auth.users NOT NULL,   -- Assigned user
  traveler_name TEXT NOT NULL,                       -- Name from MD travelers list
  can_comment BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(trip_id, shared_with)
);

-- Visitor Sessions (for pin-based access)
CREATE TABLE visitor_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Itinerary Items
CREATE TABLE itinerary_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  date DATE NOT NULL,
  time TIME NOT NULL,
  type TEXT NOT NULL, -- 'coffee', 'sightseeing', 'lunch', etc.
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  duration_minutes INT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Itinerary Comments (synced back to MD)
CREATE TABLE itinerary_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  itinerary_item_id UUID REFERENCES itinerary_items ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users NOT NULL,
  commenter_name TEXT NOT NULL,            -- Display name for MD export
  comment_text TEXT NOT NULL,
  synced_to_markdown BOOLEAN DEFAULT FALSE, -- Track if exported to MD
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Todos
CREATE TABLE todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  category TEXT NOT NULL, -- 'essentials', 'packing', etc.
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  order_index INT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Flights (supports multi-city and transfers)
CREATE TABLE flights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  flight_group_id UUID,                    -- Group transfers together
  sequence_order INT,                      -- Order in multi-leg journey
  airline TEXT NOT NULL,                   -- Full airline name (e.g., "EVA Air")
  airline_icao_code TEXT,                  -- ICAO code for logo lookup (e.g., "EVA")
  flight_number TEXT NOT NULL,
  departure_airport TEXT NOT NULL,
  departure_city TEXT,
  arrival_airport TEXT NOT NULL,
  arrival_city TEXT,
  departure_time TIMESTAMPTZ NOT NULL,
  arrival_time TIMESTAMPTZ NOT NULL,
  is_transfer BOOLEAN DEFAULT FALSE,       -- Part of a transfer
  layover_duration_minutes INT,            -- Time between connections
  status TEXT DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Accommodations
CREATE TABLE accommodations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  trip_id UUID REFERENCES trips ON DELETE CASCADE,
  name TEXT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  nights INT,
  image_url TEXT,
  address TEXT,
  status TEXT DEFAULT 'confirmed'
);

-- Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitation_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE itinerary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE itinerary_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE accommodations ENABLE ROW LEVEL SECURITY;

-- User Profiles Policies
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- Invitation Codes Policies
CREATE POLICY "Admins can manage invitation codes" ON invitation_codes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
CREATE POLICY "Anyone can view active codes" ON invitation_codes
  FOR SELECT USING (is_active = TRUE AND expires_at > NOW());

-- Trips Policies
CREATE POLICY "Users can view own trips" ON trips
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view shared trips" ON trips
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM trip_shares
      WHERE trip_id = trips.id AND shared_with = auth.uid()
    )
  );
CREATE POLICY "Users can insert own trips" ON trips
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own trips" ON trips
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own trips" ON trips
  FOR DELETE USING (auth.uid() = user_id);

-- Trip Shares Policies
CREATE POLICY "Users can view shares for their trips" ON trip_shares
  FOR SELECT USING (
    auth.uid() = shared_by OR auth.uid() = shared_with
  );
CREATE POLICY "Trip owners can create shares" ON trip_shares
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = trip_id AND user_id = auth.uid()
    )
  );
CREATE POLICY "Trip owners can delete shares" ON trip_shares
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE id = trip_id AND user_id = auth.uid()
    )
  );

-- Itinerary Comments Policies
CREATE POLICY "Users can view comments on accessible trips" ON itinerary_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM itinerary_items ii
      JOIN trips t ON ii.trip_id = t.id
      WHERE ii.id = itinerary_item_id
      AND (
        t.user_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM trip_shares ts
          WHERE ts.trip_id = t.id AND ts.shared_with = auth.uid()
        )
      )
    )
  );
CREATE POLICY "Users can add comments to shared trips" ON itinerary_comments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM itinerary_items ii
      JOIN trip_shares ts ON ii.trip_id = ts.trip_id
      WHERE ii.id = itinerary_item_id
      AND ts.shared_with = auth.uid()
      AND ts.can_comment = TRUE
    )
  );
CREATE POLICY "Users can update own comments" ON itinerary_comments
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON itinerary_comments
  FOR DELETE USING (auth.uid() = user_id);

-- Similar policies for other tables (itinerary_items, todos, flights, accommodations)
-- All follow pattern: owner can CRUD, shared users can view (and comment if enabled)
```

#### 6.2 Supabase Client Setup
```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

#### 6.3 Authentication & Authorization System

##### 6.3.1 User Roles
- **Admin**: Can generate invitation codes, manage users, access all trips
- **User**: Can create trips, share trips with other users, comment on shared trips
- **Visitor**: Temporary access via 4-digit PIN, read-only, session-based (no account)

##### 6.3.2 Sign Up Flow (with Invitation Code)
```typescript
// src/pages/Signup.tsx
1. User enters email, password, display name
2. User enters invitation code (required)
3. Validate invitation code:
   - Check if code exists and is active
   - Check if code hasn't exceeded max_uses
   - Check if code hasn't expired
4. Create Supabase auth user
5. Create user_profile record with role='user'
6. Increment invitation_code.current_uses
7. Store invitation_code in user_profile for tracking
8. Redirect to /trips
```

##### 6.3.3 Login Flow
```typescript
// src/pages/Login.tsx
1. Standard email/password login via Supabase Auth
2. Fetch user_profile to get role
3. Store role in Zustand authStore
4. Redirect based on role:
   - Admin → /admin/dashboard
   - User → /trips
```

##### 6.3.4 Visitor Access Flow (PIN-based)
```typescript
// src/pages/VisitorAccess.tsx
1. User navigates to shared trip URL: /visitor/:tripId
2. Show PIN entry screen (4-digit input)
3. Validate PIN against trips.visitor_pin
4. If valid:
   - Generate session_token (using nanoid)
   - Create visitor_sessions record with 24-hour expiry
   - Store session_token in localStorage
   - Redirect to /visitor/:tripId/view
5. If invalid: Show error, allow retry (max 5 attempts)

// Session validation on every page load
- Check localStorage for session_token
- Verify session exists and hasn't expired
- If expired/invalid: Redirect back to PIN entry
- On browser refresh or session timeout: Re-prompt for PIN
```

##### 6.3.5 Trip Sharing (Traveler Assignment)
```typescript
// src/components/features/AssignTravelerModal.tsx

// Assignment flow:
1. Trip owner clicks "Assign Travelers" button
2. Modal shows list of travelers from MD file (Travelers_Names)
3. For each traveler:
   - Input field: "Assign to user email"
   - Autocomplete search for registered users
   - Select user from dropdown
4. Create trip_shares record linking traveler_name to user_id
5. Send notification to assigned user
6. Assigned user sees trip in their "My Trips" (not separate section)
   - Trip card shows badge: "Traveling as: [Traveler Name]"
7. On next MD export, auto-add to `## Shared With` section

// Unassign flow:
1. Trip owner views "Assigned Travelers" list
2. Click remove icon next to assignment
3. Delete trip_shares record
4. User loses access immediately
5. Next MD export removes from `## Shared With`

// Multi-traveler support:
- One user can be assigned to multiple travelers in same trip
- One traveler can only be assigned to one user
- Unassigned travelers remain in MD but not shared
```

##### 6.3.6 Visitor PIN Management
```typescript
// src/components/features/VisitorPinSettings.tsx

// Generate PIN:
1. Trip owner toggles "Enable visitor access"
2. System generates random 4-digit PIN
3. Store in trips.visitor_pin
4. Display PIN to owner with copy button
5. Owner shares PIN manually (WhatsApp, SMS, etc.)

// Regenerate PIN:
1. Owner clicks "Regenerate PIN"
2. Generate new 4-digit PIN
3. Invalidate all existing visitor_sessions for this trip
4. Update trips.visitor_pin

// Disable visitor access:
1. Owner toggles off "Enable visitor access"
2. Set trips.visitor_pin = NULL
3. Delete all visitor_sessions for this trip
```

##### 6.3.7 Commenting System (Synced to MD)
```typescript
// src/components/features/ItineraryComments.tsx

// Add comment:
1. User (trip owner or assigned traveler) clicks on itinerary item
2. Comment input appears below item
3. User types comment and submits
4. Create itinerary_comments record with:
   - commenter_name (display name)
   - comment_text
   - synced_to_markdown = false
5. Real-time update via Supabase Realtime subscriptions
6. Mark trip as needing MD regeneration

// View comments:
- Show comment count badge on itinerary items
- Click to expand/collapse comments thread
- Display commenter name, timestamp, comment text
- Owner and commenter can edit/delete own comments
- All comments visible in both UI and exported MD

// MD Export:
- When owner downloads/exports MD:
  - Inject comments under relevant day/item
  - Format: `#### Comments\n- **[Name]** (2026-03-15 14:30): Great spot!`
  - Mark all comments as `synced_to_markdown = true`
- Comments become part of the MD file
- On re-upload, parse existing comments to avoid duplication

// Permissions:
- Trip owner: Can view all comments, delete any comment
- Assigned traveler: Can add/edit/delete own comments
- Visitor: Cannot view or add comments
```

#### 6.4 Custom Hooks
```typescript
// src/hooks/useAuth.ts - Auth state, login, signup, logout
// src/hooks/useUserRole.ts - Get current user role
// src/hooks/useTrips.ts - CRUD operations for trips
// src/hooks/useTripShares.ts - Manage traveler assignments
// src/hooks/useMarkdownExport.ts - Generate MD with comments and shares
// src/hooks/useVisitorSession.ts - Validate visitor sessions
// src/hooks/useTodos.ts - Todo operations
// src/hooks/useItinerary.ts - Itinerary operations
// src/hooks/useComments.ts - Comment CRUD with real-time updates
// src/hooks/useInvitationCodes.ts - Admin: manage invitation codes
```

---

### **Phase 6.5: Markdown Upload/Paste/Preview Feature**

#### 6.5.1 Markdown Format Specification
Based on the sample file `Seven+Hachi_March_2026.md`, the markdown parser should extract:

**Header Metadata** (from top of file):
- Title (H1)
- Destinations (supports multi-city: "Naeba + Tokyo" or "Tokyo → Osaka → Kyoto")
- Travelers_Count
- Travelers_Names (with optional email for user assignment: "Seven Lin <seven@example.com>")
- Period (start and end dates)

**Sections to Parse**:
- `## Overview` → Trip structure, flight times (including transfers), airport rules
- `## TODO` → Task lists with categories (Connectivity, Gear, Transport, Admin)
  - Checkbox format: `- [ ]` (uncompleted) or `- [x]` (completed)
  - Nested details under tasks
- `## Current Bookings` → Flight, accommodations, lift passes, etc.
  - **Flight parsing**: Support multi-leg journeys with transfers
    - Format: `TPE → NRT → Naeba` (with transfer at NRT)
    - Extract layover times between connections
  - Extract: Provider, dates, amounts, payment info, links
- `## Per Day Plan` → Daily itinerary with times and activities
  - Format: `### YYYY-MM-DD (Day) | Location`
  - Time-based activities with descriptions
  - **Comments section**: `#### Comments` under each day/item
    - Format: `- **[Commenter Name]** (YYYY-MM-DD HH:MM): Comment text`
- `## Financial Summary` → Cost breakdown by person
- `## Shared With` → List of assigned travelers and their user emails (auto-generated)
  - Format: `- Seven Lin <seven@example.com> (assigned on YYYY-MM-DD)`

#### 6.5.2 Markdown Parser Implementation
```typescript
// src/lib/markdownParser.ts

interface ParsedTrip {
  title: string;
  destinations: string[];              // Multi-city support
  travelers_count: number;
  travelers: Traveler[];               // {name, email?}
  start_date: string;
  end_date: string;
  overview: string;
  todos: TodoItem[];
  bookings: Booking[];                 // Includes multi-leg flights
  flights: FlightGroup[];              // Grouped transfers
  daily_plans: DailyPlan[];            // With comments
  financial_summary: FinancialItem[];
  shared_with: SharedUser[];           // Auto-generated from trip_shares
  comments: Comment[];                 // All comments for MD export
  raw_markdown: string;
}

interface FlightGroup {
  legs: FlightLeg[];                   // Multiple legs for transfers
  total_duration: number;
  has_transfer: boolean;
}

interface FlightLeg {
  airline: string;
  flight_number: string;
  from: {airport: string, city: string};
  to: {airport: string, city: string};
  departure: string;
  arrival: string;
  layover_after?: number;              // Minutes until next leg
}

export function parseMarkdown(markdown: string): ParsedTrip {
  // Parse metadata from header (multi-city destinations)
  // Extract travelers with optional emails
  // Extract TODO items with categories
  // Parse bookings (flights with transfers, hotels, etc.)
  // Parse multi-leg flights and calculate layovers
  // Parse daily itinerary with times and comments
  // Extract financial summary
  // Parse shared users list
  // Return structured data
}

export function generateMarkdown(trip: ParsedTrip): string {
  // Regenerate MD from database data
  // Include all comments under relevant sections
  // Include shared users list
  // Preserve original formatting where possible
  // Return complete markdown string
}
```

#### 6.5.3 Bottom Sheet Markdown Feature
The bottom sheet (`NewTrip` page) will have three modes:

**Mode 1: Upload .md File**
- Drag-and-drop zone with Phosphor Icons (`UploadSimple`, `FileMd`)
- Click to browse file picker
- Validate file extension (.md, .markdown)
- Read file content using FileReader API
- Parse markdown → populate database
- **Download Template**: Button to download blank MD template with proper structure

**Mode 2: Paste Markdown**
- Large textarea with placeholder "Paste your markdown here..."
- Real-time character count
- Parse on blur or "Preview" button click
- Phosphor Icon: `ClipboardText`

**Mode 3: Download Template**
- Generate blank markdown template with:
  - All required sections (Overview, TODO, Bookings, Per Day Plan, etc.)
  - Example format for multi-city destinations
  - Example format for transfer flights
  - Example format for traveler emails
  - Comment section placeholders
- Download as `waypoint-template.md`

**Mode 3: Preview Parsed Data**
- Split view: Raw markdown (left) + Rendered preview (right) on tablet/desktop
- Stacked view on mobile: Toggle between raw/preview
- Use `react-markdown` with `remark-gfm` for rendering
- Show extracted data in cards:
  - Trip metadata card
  - TODO items grouped by category
  - Bookings timeline
  - Daily itinerary preview
- "Confirm & Create Trip" button to save to Supabase

#### 6.5.4 UI Components for Markdown Feature
```typescript
// src/components/features/MarkdownUpload.tsx
// - File drop zone
// - Paste textarea
// - Mode switcher (upload/paste)

// src/components/features/MarkdownPreview.tsx
// - Rendered markdown display
// - Extracted data cards
// - Toggle raw/preview

// src/components/features/ParsedDataSummary.tsx
// - Shows extracted trip info before saving
// - Editable fields for corrections
```

#### 6.5.5 Markdown Storage & Sync Strategy

**Upload Flow (MD → Database):**
1. User uploads/pastes markdown file
2. Parse markdown and extract all data
3. Store original in `trips.markdown_source`
4. Calculate hash and store in `trips.markdown_hash`
5. Populate normalized tables (trips, flights, itinerary_items, todos, etc.)
6. Extract traveler emails and create pending assignments

**Edit Flow (Database → MD):**
1. **Users can ONLY edit by re-uploading MD file**
2. No in-app editing of trip data (read-only UI)
3. "Edit Trip" button downloads current MD with all updates
4. User edits locally and re-uploads
5. System detects changes via hash comparison
6. Re-parse and update database

**Comment Sync (Database → MD):**
1. When user adds comment via UI, store in `itinerary_comments`
2. Mark `synced_to_markdown = false`
3. On next MD export/download:
   - Inject comments under relevant sections
   - Format: `#### Comments\n- **[Name]** (timestamp): text`
   - Mark `synced_to_markdown = true`
4. Comments persist in MD file for version control

**Share Sync (Database → MD):**
1. When owner assigns traveler to user, create `trip_shares` record
2. On MD export/download:
   - Auto-generate `## Shared With` section
   - List all assigned users with emails and dates
3. User can see who has access in the MD file itself

#### 6.5.6 Design Constraints
- **No emojis**: Use Phosphor Icons instead (e.g., `Airplane`, `House`, `CheckSquare`)
- **No system UI**: Custom-styled file input, no native `<input type="file">` appearance
- **Mobile-first**: Touch-friendly drop zone (min 44px touch targets)
- **Accessibility**: Keyboard navigation, screen reader announcements for upload status

---

### **Phase 6.6: Airline Logo System**

#### 6.6.1 Airline Logo Assets
**Location**: `public/airline-logos/`

**Structure**:
- `flightaware/` - 1,424 airline logos (primary source)
- `radarbox/` - 812 airline logos (backup/fallback)
- `logo_colors.json` - Brand colors mapped by ICAO code
- `logo_sets.json` - Metadata about logo availability

**Logo Naming**: All logos use ICAO airline codes (e.g., `EVA.png`, `AAL.png`, `CPA.png`)

#### 6.6.2 Airline Logo Utilities
```typescript
// src/lib/airlineLogos.ts

import logoColors from '/airline-logos/logo_colors.json';

interface AirlineColors {
  primary: string;
  secondary?: string;
}

// ICAO code mapping for common airlines
const AIRLINE_ICAO_MAP: Record<string, string> = {
  'EVA Air': 'EVA',
  'China Airlines': 'CAL',
  'Cathay Pacific': 'CPA',
  'Japan Airlines': 'JAL',
  'ANA': 'ANA',
  'Singapore Airlines': 'SIA',
  'Thai Airways': 'THA',
  'Korean Air': 'KAL',
  'Asiana': 'AAR',
  'United': 'UAL',
  'Delta': 'DAL',
  'American': 'AAL',
  // ... add more mappings
};

export function getAirlineICAO(airlineName: string): string | null {
  // Direct lookup
  if (AIRLINE_ICAO_MAP[airlineName]) {
    return AIRLINE_ICAO_MAP[airlineName];
  }
  
  // Try case-insensitive match
  const normalized = airlineName.toLowerCase();
  for (const [name, code] of Object.entries(AIRLINE_ICAO_MAP)) {
    if (name.toLowerCase() === normalized) {
      return code;
    }
  }
  
  return null;
}

export function getAirlineLogoPath(icaoCode: string): string {
  return `/airline-logos/flightaware/${icaoCode}.png`;
}

export function getAirlineColors(icaoCode: string): AirlineColors {
  const key = `${icaoCode}.png`;
  return logoColors[key] || { primary: '#006AFF' }; // Default to accent blue
}

export function hasAirlineLogo(icaoCode: string): boolean {
  // Check if logo exists in flightaware set
  // This could be enhanced with actual file existence check
  return !!logoColors[`${icaoCode}.png`];
}
```

#### 6.6.3 AirlineLogo Component
```typescript
// src/components/ui/AirlineLogo.tsx

import { Airplane } from '@phosphor-icons/react';
import { getAirlineLogoPath, hasAirlineLogo } from '@/lib/airlineLogos';

interface AirlineLogoProps {
  icaoCode: string;
  airlineName: string;
  size?: number; // Default: 32px
  className?: string;
}

export function AirlineLogo({ 
  icaoCode, 
  airlineName, 
  size = 32,
  className = '' 
}: AirlineLogoProps) {
  const [imageError, setImageError] = useState(false);
  const logoPath = getAirlineLogoPath(icaoCode);
  
  // Fallback to Phosphor icon if logo not available
  if (imageError || !hasAirlineLogo(icaoCode)) {
    return (
      <div 
        className={`airline-logo-fallback ${className}`}
        style={{ 
          width: size, 
          height: size,
          borderRadius: '50%',
          background: 'var(--card-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <Airplane size={size * 0.6} weight="fill" />
      </div>
    );
  }
  
  return (
    <img
      src={logoPath}
      alt={`${airlineName} logo`}
      className={`airline-logo ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        border: '1px solid rgba(255,255,255,0.1)'
      }}
      onError={() => setImageError(true)}
    />
  );
}
```

#### 6.6.4 FlightCard with Airline Branding
```typescript
// src/components/features/FlightCard.tsx

import { AirlineLogo } from '@/components/ui/AirlineLogo';
import { getAirlineColors } from '@/lib/airlineLogos';

interface FlightCardProps {
  airline: string;
  airlineIcao: string;
  flightNumber: string;
  departure: { airport: string; city: string; time: string };
  arrival: { airport: string; city: string; time: string };
  isTransfer?: boolean;
  layoverMinutes?: number;
}

export function FlightCard({ 
  airline, 
  airlineIcao, 
  flightNumber,
  departure,
  arrival,
  isTransfer,
  layoverMinutes
}: FlightCardProps) {
  const colors = getAirlineColors(airlineIcao);
  
  return (
    <div 
      className="flight-card"
      style={{
        borderLeft: `3px solid ${colors.primary}`,
        background: `linear-gradient(135deg, ${colors.primary}08, transparent)`
      }}
    >
      {/* Airline Header */}
      <div className="flight-header">
        <AirlineLogo 
          icaoCode={airlineIcao} 
          airlineName={airline}
          size={32}
        />
        <div className="flight-info">
          <span className="airline-name">{airline}</span>
          <span className="flight-number">{flightNumber}</span>
        </div>
      </div>
      
      {/* Route */}
      <div className="flight-route">
        <div className="airport">
          <span className="code">{departure.airport}</span>
          <span className="city">{departure.city}</span>
          <span className="time">{departure.time}</span>
        </div>
        
        <div className="route-line" style={{ borderColor: colors.primary }}>
          <Airplane size={16} weight="fill" style={{ color: colors.primary }} />
        </div>
        
        <div className="airport">
          <span className="code">{arrival.airport}</span>
          <span className="city">{arrival.city}</span>
          <span className="time">{arrival.time}</span>
        </div>
      </div>
      
      {/* Transfer/Layover Indicator */}
      {isTransfer && layoverMinutes && (
        <div className="layover-badge">
          Layover: {Math.floor(layoverMinutes / 60)}h {layoverMinutes % 60}m
        </div>
      )}
    </div>
  );
}
```

#### 6.6.5 Multi-Leg Flight Display
```typescript
// src/components/features/FlightGroup.tsx

export function FlightGroup({ flights }: { flights: FlightLeg[] }) {
  return (
    <div className="flight-group">
      {flights.map((flight, index) => (
        <React.Fragment key={flight.id}>
          <FlightCard
            airline={flight.airline}
            airlineIcao={flight.airline_icao_code}
            flightNumber={flight.flight_number}
            departure={{
              airport: flight.departure_airport,
              city: flight.departure_city,
              time: formatTime(flight.departure_time)
            }}
            arrival={{
              airport: flight.arrival_airport,
              city: flight.arrival_city,
              time: formatTime(flight.arrival_time)
            }}
            isTransfer={flight.is_transfer}
            layoverMinutes={flight.layover_duration_minutes}
          />
          
          {/* Transfer Connector */}
          {index < flights.length - 1 && (
            <div className="transfer-connector">
              <div className="connector-line" />
              <div className="transfer-label">
                Transfer at {flight.arrival_airport}
              </div>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
```

#### 6.6.6 Markdown Parser Enhancement
```typescript
// Update parseMarkdown to extract ICAO codes

export function parseMarkdown(markdown: string): ParsedTrip {
  // ... existing parsing
  
  // Parse flight with airline detection
  // Example: "Flight: EVA Air BR198 (TPE → NRT)"
  const flightMatch = line.match(/Flight:\s*(.+?)\s+([A-Z0-9]+)\s*\((.+)\)/);
  if (flightMatch) {
    const airlineName = flightMatch[1].trim();
    const flightNumber = flightMatch[2];
    const icaoCode = getAirlineICAO(airlineName) || extractICAOFromFlightNumber(flightNumber);
    
    flights.push({
      airline: airlineName,
      airline_icao_code: icaoCode,
      flight_number: flightNumber,
      // ... rest of flight data
    });
  }
}

function extractICAOFromFlightNumber(flightNumber: string): string | null {
  // Extract 2-letter code from flight number (e.g., "BR198" → "EVA" via lookup)
  const prefix = flightNumber.match(/^([A-Z]{2})/)?.[1];
  if (prefix) {
    // Map flight number prefix to ICAO (BR → EVA, CI → CAL, etc.)
    const FLIGHT_PREFIX_MAP = {
      'BR': 'EVA',
      'CI': 'CAL',
      'CX': 'CPA',
      'JL': 'JAL',
      'NH': 'ANA',
      // ... add more mappings
    };
    return FLIGHT_PREFIX_MAP[prefix] || null;
  }
  return null;
}
```

---

### **Phase 7: State Management**

**Progress Tag:** `PARTIAL`

**Status (2026-03-29 11:00 UTC+08): React hooks-based, Zustand not adopted**
- ✅ Auth state managed via `useAuth` hook (Supabase auth listener)
- ✅ Trip state managed via `useTrips` hook (fetches with relations, CRUD ops)
- ✅ Itinerary state managed via `useItinerary` hook (CRUD ops)
- ✅ `src/store/` directory exists but is empty - no Zustand stores created
- ❌ Zustand not installed or used. All state managed via `useState`/`useEffect` hooks.
- ⚠️ Decision point: Migrate to Zustand for optimistic updates and shared state, or continue hooks-only?
- ⚠️ Todo toggles are local-only (not persisted to Supabase) - needs `useTodos` hook

#### 7.1 Zustand Stores
```typescript
// src/store/authStore.ts - User session
// src/store/tripStore.ts - Current trip context
// src/store/uiStore.ts - Theme, locale, modals
// src/store/todoStore.ts - Todo optimistic updates
```

#### 7.2 State Architecture
- **Auth state**: Synced with Supabase auth listener
- **Trip state**: Current active trip for detail pages
- **UI state**: Theme preference (persisted to localStorage), locale, bottom sheet open/closed
- **Optimistic updates**: Todos toggle immediately, sync to Supabase in background

---

### **Phase 8: Routing & Pages**

**Progress Tag:** `ADVANCED`

**Status (2026-03-29 11:00 UTC+08): All pages exist, functional issues remain**
- ✅ **Landing**: Hero with CTA
- ✅ **Login**: Email/password login form
- ✅ **Signup**: Registration form with invitation code
- ✅ **Trips**: Trip listing with hero, cards, responsive bottom sheet, auto-import markdown flow
- ✅ **TripDetail (Overview)**: Flight cards from DB, meta pills, responsive swimlanes
- ✅ **Daily (Itinerary)**: Responsive multi-day timeline (3 desktop / 2 tablet / 1 phone), date selector with active/displayed pills, drag-to-reorder
- ✅ **Todo**: Task groups with interactive checkboxes, progress bar
- ✅ **Profile**: User profile page
- ✅ **NewTrip**: Markdown upload/paste/preview with template download, auto-create on upload
- ✅ **TripSettings**: Share management, visitor PIN, trip metadata
- ✅ **EditTrip**: Download trip as markdown for editing
- ✅ **VisitorPinEntry**: 4-digit PIN input with validation
- ✅ **VisitorTripView**: Read-only trip view
- ✅ **AdminDashboard**: Overview stats
- ✅ **InvitationManagement**: Create/view/deactivate codes
- ✅ **UserManagement**: View users, change roles
- ⚠️ Functional issues: See QA findings below

#### 8.1 Route Structure
```typescript
// src/App.tsx
<Routes>
  {/* Public routes */}
  <Route path="/" element={<Landing />} />
  <Route path="/login" element={<Login />} />
  <Route path="/signup" element={<Signup />} />
  
  {/* Visitor routes (PIN-based access) */}
  <Route path="/visitor/:tripId" element={<VisitorPinEntry />} />
  <Route path="/visitor/:tripId/view" element={<VisitorTripView />}>
    <Route index element={<Navigate to="overview" />} />
    <Route path="overview" element={<Overview />} />
    <Route path="itinerary" element={<Itinerary />} />
    {/* No todo access for visitors */}
  </Route>
  
  {/* Protected routes (authenticated users) */}
  <Route element={<ProtectedRoute />}>
    <Route path="/trips" element={<MyTrips />} /> {/* Shows owned + assigned trips */}
    <Route path="/trips/:tripId" element={<TripLayout />}>
      <Route index element={<Navigate to="overview" />} />
      <Route path="overview" element={<Overview />} />
      <Route path="itinerary" element={<Itinerary />} />
      <Route path="todo" element={<Todo />} />
      <Route path="settings" element={<TripSettings />} />
      <Route path="edit" element={<EditTrip />} /> {/* Download MD for editing */}
    </Route>
    <Route path="/trips/new" element={<NewTrip />} />
    <Route path="/profile" element={<UserProfile />} />
  </Route>
  
  {/* Admin routes */}
  <Route element={<AdminRoute />}>
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="/admin/invitations" element={<InvitationManagement />} />
    <Route path="/admin/users" element={<UserManagement />} />
  </Route>
</Routes>
```

#### 8.2 Page Components

**Public Pages:**
- **`Landing`**: Hero with CTA → redirects to `/trips` if logged in (mobile-first)
- **`Login`**: Email/password login form (mobile-first)
- **`Signup`**: Registration form with invitation code requirement (mobile-first)

**Visitor Pages:**
- **`VisitorPinEntry`**: 4-digit PIN input screen for trip access
- **`VisitorTripView`**: Read-only trip view (overview + itinerary only, no comments)

**User Pages:**
- **`MyTrips`**: Grid of all accessible trips (owned + assigned as traveler, mobile-first)
  - Owned trips: Show "Owner" badge
  - Assigned trips: Show "Traveling as: [Name]" badge
- **`TripLayout`**: Shared layout with header + tabs (mobile-first)
  - Read-only view for all trip data
  - "Edit Trip" button downloads current MD with comments/shares
- **`Overview`**: Flight + accommodation cards (mobile-first)
- **`Itinerary`**: Date selector + timeline + comments (mobile-first)
- **`Todo`**: Progress + task groups (mobile-first)
- **`TripSettings`**: Share management, visitor PIN, trip metadata
- **`NewTrip`**: Bottom sheet with markdown upload/paste/preview + template download (mobile-first)
- **`EditTrip`**: Download current MD → user edits locally → re-upload (mobile-first)
- **`UserProfile`**: User settings, display name, password change

**Admin Pages:**
- **`AdminDashboard`**: Overview of users, trips, invitation codes
- **`InvitationManagement`**: Create, view, deactivate invitation codes
- **`UserManagement`**: View users, change roles, deactivate accounts

---

### **Phase 9: Responsive Design**

**Progress Tag:** `ADVANCED`

**Status (2026-03-29 11:00 UTC+08): Substantially complete**
- ✅ Mobile-first approach implemented across all pages
- ✅ Responsive breakpoints: phone (<640px), tablet (640-1023px), desktop (1024px+)
- ✅ Daily page: 3 columns desktop, 2 columns tablet, 1 column phone with day headers
- ✅ Trips page: desktop detection at 641px for floating bottom sheet panel
- ✅ Card constraints: max-width 640px for all cards
- ✅ Page max-width: 1400px on desktop with centered layout
- ✅ Unified padding system: 24px mobile, 40px desktop
- ✅ Smooth scroll fade effects: 30px gradient mask-image on all scrollable sections
- ✅ Fixed headers with gradient backgrounds extending full width
- ✅ Left-aligned headers and tabs on desktop
- ⚠️ Breakpoint inconsistency: Trips page uses 641px, Daily uses 640px/1024px - should unify

#### 9.1 Breakpoints
```css
/* Mobile-first approach */
--breakpoint-sm: 640px;  /* Tablet portrait */
--breakpoint-md: 768px;  /* Tablet landscape */
--breakpoint-lg: 1024px; /* Desktop */
--breakpoint-xl: 1440px; /* Large desktop */
```

#### 9.2 Adaptive Layouts (Mobile-First Approach)
- **Mobile (< 640px)**: PRIMARY DESIGN TARGET - Single column, bottom sheet navigation, optimized touch targets
- **Tablet (640-1024px)**: Enhance mobile layout - Two-column grid for cards, side drawer
- **Desktop (> 1024px)**: Further enhancement - Three-column grid, persistent sidebar, larger hero

**Design Priority**: All features must work perfectly on mobile first, then progressively enhance for larger screens.

#### 9.3 Remove Fixed Artboard Sizes
Replace `width: 440px; height: 960px;` with responsive containers using `max-width` and `min-height`.

---

### **Phase 10: GitHub Pages Deployment**

**Progress Tag:** `NOT_STARTED`

#### 10.1 Vite Config for GitHub Pages
```typescript
// vite.config.ts
export default defineConfig({
  base: '/waypoint/', // Replace with your repo name
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});
```

#### 10.2 GitHub Actions Workflow
```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist
```

#### 10.3 Environment Variables
Store Supabase credentials in GitHub Secrets, inject at build time.

---

### **Phase 11: Polish & Accessibility**

**Progress Tag:** `IN_PROGRESS`

**Status (2026-03-29 11:00 UTC+08): Partially complete**
- ✅ Improved interactive readability/contrast for floating sheet controls
- ✅ Reduced accidental text selection during Trips interactions
- ✅ Isolated style scopes to avoid unintended cross-component typography coupling (CSS scoping pattern enforced)
- ✅ ConfirmDialog for destructive actions (delete trip)
- ✅ Loading states on Trips, TripDetail, Daily, Todo pages
- ✅ Empty states ("No plans for this day", "Trip not found")
- ✅ Semantic HTML (`<main>`, `<article>`, `<nav>`, `<section>`, `<header>`)
- ✅ ARIA labels on IconButtons
- ❌ No error boundaries
- ❌ No toast notifications
- ❌ No loading skeletons (just text "Loading...")
- ❌ No keyboard navigation for modals/sheets (escape to close)
- ❌ No WCAG contrast audit

#### 11.1 Error Handling
- **Error boundaries**: Catch React errors, show fallback UI
- **Toast notifications**: Success/error feedback for actions
- **Loading skeletons**: Shimmer placeholders while fetching data
- **Empty states**: Friendly messages when no data exists

#### 11.2 Accessibility
- **Semantic HTML**: Use `<button>`, `<nav>`, `<main>`, `<article>`
- **ARIA labels**: Icon buttons, status indicators
- **Keyboard navigation**: Tab order, focus management, escape to close modals
- **Screen reader**: Announce dynamic content changes
- **Color contrast**: WCAG AA compliance (4.5:1 for text)

#### 11.3 Performance
- **Code splitting**: Lazy load routes with `React.lazy()`
- **Image optimization**: WebP format, lazy loading
- **Bundle analysis**: Keep initial bundle < 200KB
- **Caching**: Service worker for offline support (optional)

---

## Implementation Order (Recommended)

1. **Week 1**: Foundation (Vite setup, design tokens, shared CSS, Phosphor Icons, Avenir Next font)
2. **Week 2**: Component library (UI primitives with Phosphor Icons, layout components, markdown preview)
3. **Week 3**: Supabase schema (multi-city trips, transfer flights, traveler assignments, MD sync)
4. **Week 4**: Authentication system (signup with invitation, login, role-based access)
5. **Week 5**: Visitor PIN access (PIN entry, session management, read-only views)
6. **Week 6**: Traveler assignment (assign MD travelers to users, auto-sync to MD)
7. **Week 7**: Commenting system (add/edit/delete, real-time updates, sync to MD export)
8. **Week 8**: Markdown system (upload/paste, template download, multi-city parser, MD export with comments)
9. **Week 9**: Page conversion (routing, static → dynamic data, mobile-first layouts)
10. **Week 10**: Theming + i18n (theme switcher, translation files for en/ja/zh-TW)
11. **Week 11**: Animations (Framer Motion, micro-interactions, mobile gestures)
12. **Week 12**: Mobile optimization (touch targets, gestures, performance)
13. **Week 13**: Admin dashboard (invitation code management, user management)
14. **Week 14**: Responsive enhancement (tablet/desktop layouts)
15. **Week 15**: Polish (error handling, accessibility, testing)
16. **Week 16**: Deployment (GitHub Actions, environment config)
17. **Week 17**: QA + iteration

---

## Key Decisions & Trade-offs

### ✅ **Why Vite?**
- Faster than CRA, better DX, native ESM
- Excellent TypeScript support
- Optimized production builds

### ✅ **Why Zustand over Context?**
- Less boilerplate than Context
- Better performance (no unnecessary re-renders)
- DevTools support
- Simpler than Redux for this scale

### ✅ **Why Framer Motion?**
- Declarative animation API
- Spring physics out of the box
- Gesture support (drag, tap)
- Layout animations (shared element transitions)

### ✅ **Why CSS Modules over Tailwind?**
- Your existing styles are already CSS-based
- Better for design system with tokens
- No utility class bloat
- (Could add Tailwind later if desired)

### ⚠️ **GitHub Pages Limitations**
- Static hosting only (no server-side rendering)
- Supabase handles all backend logic
- Client-side routing requires 404.html trick or hash routing

---

## Estimated Effort

- **Design system extraction**: 2-3 days
- **Component library**: 1 week
- **Supabase schema + RLS policies**: 1 week
- **Authentication system (signup, login, roles)**: 1 week
- **Visitor PIN access system**: 3-4 days
- **Trip sharing functionality**: 1 week
- **Commenting system with real-time**: 1 week
- **Markdown system (upload/edit/export/sync)**: 1.5 weeks
- **Multi-city & transfer flight support**: 3-4 days
- **Page conversion**: 1 week
- **Theming + i18n (3 languages)**: 3-4 days
- **Animations + micro-interactions**: 3-4 days
- **Admin dashboard**: 3-4 days
- **Responsive design**: 3-4 days
- **Deployment + CI/CD**: 1 day
- **Polish + testing**: 1 week

**Total**: ~16-18 weeks for full production-ready app with MD-based editing, multi-city support, and comment sync

## Next Steps

**Updated recommendations based on QA review (2026-03-29 11:00 UTC+08):**

### Current Status Summary
- **Overall Progress**: ~55% complete
- **UI/UX Foundation**: Strong (responsive layouts, design consistency, smooth interactions)
- **Backend Integration**: Functional (Supabase auth, trips, flights, itinerary items, todos all insert correctly)
- **Feature Completeness**: 16 pages exist, core CRUD flow works end-to-end (import MD → view trip → itinerary → todo)
- **CSS Architecture**: ✅ Fully scoped and collision-free
- **Key Gap**: Data persistence for todo toggles, accommodation parsing, and several planned features (comments, sharing, visitor sessions) not yet wired up

### QA Findings (2026-03-29)

**Critical Bugs:**
1. **Todo toggles not persisted** - `Todo.tsx` uses local `useState` for checkbox toggles. No `useTodos` hook exists. Toggling a todo checkbox resets on page refresh.
2. **TripDetail accommodation is hardcoded** - `TripDetail.tsx:115-121` has a hardcoded "W Osaka" accommodation card. No accommodation data is parsed from markdown or fetched from Supabase. The `accommodations` table exists in the schema but is never populated.
3. **TripDetail hero image hardcoded** - `tripBackgrounds` map at `TripDetail.tsx:110-113` only maps two hardcoded trip IDs to images. Dynamic trips from import get fallback images only.

**Functional Issues:**
4. **Markdown parser doesn't parse accommodations** - The `parseMarkdown` function in `markdownParser.ts` doesn't extract accommodation/hotel data from the markdown. The "Current Bookings" section parsing is incomplete.
5. **NewTrip page duplicates Trips import flow** - Both `Trips.tsx` (bottom sheet) and `NewTrip.tsx` have independent markdown upload + auto-create flows. The NewTrip page still has the full preview/paste flow which may confuse users about which path to use.
6. **No `useTodos` hook** - Planned in the hooks list but never created. Todo operations (toggle, add, delete) need Supabase persistence.
7. **Flight departure/arrival times stored as text** - The DB schema has `departure_time` and `arrival_time` as TEXT, but the PLAN.md schema shows TIMESTAMPTZ. The parser sends time strings like "08:00", not full timestamps. This works but the date context is lost.
8. **Console.log debug statements still present** - `useTrips.ts:177-189` and `Trips.tsx:24` have console.log statements that should be removed for production.

**UX Issues:**
9. **"Add new item" button on Todo page uses `alert()`** - `Todo.tsx:159` shows `alert('Add new todo functionality - coming soon!')` - should either implement or hide.
10. **No trip cover images from markdown** - Trips page hero and cards use a hardcoded array of 2 local images that cycle. No cover image is parsed or stored from markdown.
11. **Breakpoint inconsistency** - Trips page uses `641px` for desktop detection, Daily page uses `640px`/`1024px`. Should unify around the tokens defined in `tokens.css`.

**Missing Planned Features (not yet started):**
12. i18n (Phase 5) - not started
13. Zustand state management (Phase 7) - not adopted, hooks-only approach
14. Commenting system - not started
15. Trip sharing / traveler assignment - UI exists but no real backend wiring
16. Visitor session validation - PIN entry page exists but session management not implemented
17. GitHub Pages deployment / CI/CD (Phase 10) - not started
18. Error boundaries, toast notifications, loading skeletons (Phase 11) - not started

### Immediate Priority (Next 1-2 sessions)
1. **Create `useTodos` hook** - Persist todo toggles to Supabase. This is the most visible broken feature.
2. **Parse accommodations from markdown** - Extract hotel/accommodation data from the "Current Bookings" section and populate the `accommodations` table.
3. **Wire TripDetail to real accommodation data** - Replace hardcoded "W Osaka" card with data from Supabase.
4. **Clean up debug console.logs** - Remove development logging from `useTrips.ts` and `Trips.tsx`.

### Short-term Priority (Next 2-4 sessions)
5. **Dynamic trip cover images** - Parse or auto-assign cover images for trips.
6. **Unify breakpoints** - Standardize all responsive breakpoints to match `tokens.css` values.
7. **Implement "Add new item" on Todo page** - Create a todo add modal instead of alert().
8. **Remove or clarify duplicate import flows** - Decide between Trips bottom sheet vs NewTrip page for markdown import.

### Medium-term Priority (Next 1-2 months)
9. **Commenting system** - Real-time comments on itinerary items
10. **Trip sharing** - Traveler assignment, shared trip access
11. **Visitor session management** - PIN validation, session tokens, expiry
12. **Error boundaries + toast notifications** - Production-grade error handling
13. **i18n** - Translation files for en/ja/zh-TW
14. **Deployment** - GitHub Pages CI/CD pipeline

### Previous Session Progress

**Session 2026-03-18:**
- ✅ Fixed markdown parser date extraction bug (was sending "Day 1 (2026-04-01)" instead of "2026-04-01")
- ✅ Fixed RLS INSERT policies (migration 005 - separate policies with WITH CHECK)
- ✅ Implemented responsive Daily page (3 columns desktop, 2 tablet, 1 phone)
- ✅ Added "displayed" date pill styling (darker orange for visible adjacent dates)
- ✅ Added day column headers for multi-day view
- ✅ Compact FlightCard layout with enlarged airplane icon

**Session 2026-03-15:**
- ✅ CSS scoping pattern enforced across all pages
- ✅ Trips page desktop layout fix (breakpoint mismatch)
- ✅ AdminDashboard header collision fix
- ✅ Auto-import markdown flow on Trips page (drop file → create trip → redirect)

---

## CSS Scoping Pattern (CRITICAL - MUST FOLLOW)

**Date Added**: 2026-03-15  
**Status**: ✅ **ENFORCED** - All page CSS files have been scoped

### Problem Solved
CSS class name collisions were causing layout issues across pages. Shared class names like `.cards-container`, `.horizontal-scroll`, `.info-panel`, `.panel-handle`, etc. were defined in multiple page CSS files without scoping. When navigating between pages in the SPA, Vite keeps all loaded CSS active, causing styles from one page to leak into another.

### Solution: Page-Scoped CSS Selectors

**All shared CSS class names MUST be scoped under their page's wrapper class.**

#### Scoping Pattern by Page

| Page | Wrapper Class | Scoped Selectors |
|------|--------------|------------------|
| Profile | `.profile-page` | `.profile-page .cards-container`, `.profile-page .horizontal-scroll`, `.profile-page .info-panel`, etc. |
| AdminDashboard | `.admin-dashboard-page` | `.admin-dashboard-page .cards-container`, `.admin-dashboard-page .horizontal-scroll`, `.admin-dashboard-page .info-panel`, etc. |
| UserManagement | `.user-management-page` | `.user-management-page .cards-container`, `.user-management-page .horizontal-scroll`, `.user-management-page .info-panel`, etc. |
| InvitationManagement | `.invitation-management-page` | `.invitation-management-page .cards-container`, `.invitation-management-page .horizontal-scroll`, `.invitation-management-page .info-panel`, etc. |
| Trips | `.trips-page` | `.trips-page .cards-container`, `.trips-page .horizontal-scroll`, `.trips-page .bottom-sheet`, etc. |

#### Shared Classes That MUST Be Scoped

The following class names are commonly shared across pages and **MUST ALWAYS** be scoped:

- `.cards-container`
- `.horizontal-scroll`
- `.info-panel` *(responsive: bottom sheet on mobile, floating panel on desktop ≥641px)*
- `.info-panel.open`
- `.panel-handle`
- `.panel-title`
- `.panel-close`
- `.panel-content`
- `.panel-content-detail`
- `.panel-placeholder`
- `.panel-tabs`
- `.panel-tab`
- `.page-overlay`
- `.info-toggle`
- `.bottom-sheet` (Trips page specific)

#### Enforcement Rules

**BEFORE adding any new CSS class to a page CSS file:**

1. ✅ **Check if the class name is generic** (e.g., `.container`, `.card`, `.panel`, `.header`, etc.)
2. ✅ **If generic, ALWAYS scope it** under the page wrapper class
3. ✅ **Page-specific classes can remain unscoped** (e.g., `.profile-card`, `.admin-nav`, `.user-title`)

**Example - CORRECT:**
```css
/* Profile.css */
.profile-page .cards-container {
  margin-top: auto;
  margin-bottom: 40px;
}

.profile-page .horizontal-scroll {
  display: flex;
  gap: 16px;
}

/* Page-specific class - no scoping needed */
.profile-card {
  width: 180px;
  height: 240px;
}
```

**Example - INCORRECT:**
```css
/* Profile.css */
.cards-container {  /* ❌ NOT SCOPED - will collide with other pages */
  margin-top: auto;
}

.horizontal-scroll {  /* ❌ NOT SCOPED - will collide with other pages */
  display: flex;
}
```

#### Media Query Scoping

Shared classes in media queries **MUST ALSO be scoped:**

```css
@media (min-width: 641px) {
  .profile-page .cards-container {
    width: calc(100% - var(--floating-sheet-space));
  }
  
  .profile-page .horizontal-scroll {
    mask-image: linear-gradient(to right, #000 0%, #000 calc(100% - 140px), transparent 100%);
  }
}
```

#### Verification Checklist

When editing page CSS files, verify:

- [ ] All generic class names are scoped under page wrapper
- [ ] Media query selectors are also scoped
- [ ] Pseudo-selectors maintain scoping (e.g., `.profile-page .info-panel:hover`)
- [ ] Nested selectors maintain scoping (e.g., `.profile-page .info-panel .panel-handle`)

**This pattern prevents CSS collisions and ensures consistent styling across all pages.**
