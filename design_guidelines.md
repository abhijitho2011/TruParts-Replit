# TruParts ERP Design Guidelines

## Design Approach: Enterprise Design System

**Selected Framework**: Ant Design + Carbon Design System hybrid
**Rationale**: Information-dense enterprise application requiring maximum efficiency, clear data hierarchy, and robust form patterns for daily commercial operations.

---

## Core Design Principles

1. **Data-First Interface**: Prioritize information density and scanability over aesthetics
2. **Workflow Efficiency**: Minimize clicks, keyboard-friendly, quick data entry
3. **Hierarchical Clarity**: Clear visual hierarchy for complex nested data (Make→Model→Variant)
4. **Error Prevention**: Inline validation, clear states, confirmation dialogs for critical actions

---

## Typography System

**Font Family**: Inter (via Google Fonts CDN)

**Hierarchy**:
- Page Titles: text-2xl font-semibold
- Section Headers: text-lg font-semibold
- Card Titles: text-base font-medium
- Body Text: text-sm
- Helper Text: text-xs text-gray-600
- Table Headers: text-xs font-medium uppercase tracking-wide
- Data Values: text-sm font-mono (for SKUs, prices, quantities)

---

## Layout System

**Spacing Units**: Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4, p-6
- Section gaps: gap-6, gap-8
- Page margins: mx-4, mx-6, mx-8

**Grid Structure**:
- Dashboard: 3-column grid (lg:grid-cols-3) for stat cards
- Inventory/Tables: Full-width single column with sidebar filters
- Forms: 2-column layout (lg:grid-cols-2) for efficient data entry
- Settings: Sidebar navigation + content area (aside + main pattern)

---

## Component Library

### Navigation
- **Top Bar**: Logo left, user profile right, notifications, height h-16
- **Sidebar Navigation**: Fixed left sidebar (w-64), collapsible to icons (w-16)
- **Breadcrumbs**: Below top bar for deep navigation paths (Make → Model → Variant)

### Data Display
- **Tables**: Striped rows, sticky headers, sortable columns, row hover states, alternating row backgrounds
- **Stats Cards**: Bordered cards with icon, label, value, trend indicator
- **Badges**: Status indicators (In Stock: green, Low Stock: orange, Out: red)
- **Tags**: For categories, brands, SKUs - small, colored, dismissible where appropriate

### Forms
- **Input Groups**: Label above, input below, helper text beneath
- **Dropdowns**: Searchable select with Clear button for vehicle/category hierarchies
- **Multi-SKU Entry**: Table-like input grid with Add/Remove row actions
- **Inline Validation**: Real-time feedback, error states with red borders and messages
- **Action Buttons**: Primary (blue), Secondary (gray), Danger (red), positioned consistently bottom-right

### Modals & Overlays
- **Add/Edit Dialogs**: Centered modal, max-w-2xl, with clear header, scrollable body, sticky footer actions
- **Confirmation Dialogs**: Small centered modal (max-w-md) for delete/critical actions
- **Filter Panel**: Slide-out right panel for inventory filtering

### Billing/POS Interface
- **Split Layout**: Left: product search/cart (2/3 width), Right: invoice summary (1/3 width)
- **Cart Items**: Table format with quantity spinners, live price updates
- **Calculator Style**: Large touch-friendly number pad for cash/bank entry
- **Keyboard Shortcuts**: Visible hints (F2: Add Item, F9: Payment, etc.)

---

## Information Architecture

**Dashboard**: 
- Top row: 4 stat cards (Sales Today, Outstanding, Low Stock, Total Inventory Value)
- Middle: Recent sales table + Quick actions
- Bottom: Charts (sales trends, top brands)

**Inventory Module**:
- Left: Filter sidebar (Make/Model/Variant, Category, Brand, Stock Status)
- Right: Searchable table with SKU, Name, Brand, Stock, Price columns
- Actions: Edit, View Details, Adjust Stock (icon buttons)

**Sales/Billing**:
- Full-screen optimized layout
- Prominent search bar for SKU/item name
- Cart always visible
- Party selection at top
- Payment section at bottom with clear total/received/balance

**Settings**:
- Left sidebar menu (hierarchical structure matching spec)
- Right content area with tabbed interfaces for master data management

---

## Color Usage Philosophy

Focus on functional colors only:
- Status indicators (success, warning, error, info)
- Table alternating rows for scanability
- Form validation states
- Interactive element states (hover, active, disabled)

---

## Responsive Behavior

**Desktop-First** (lg breakpoint primary):
- lg: Full sidebar visible, multi-column layouts
- md: Sidebar collapses to icons, tables remain full-featured
- sm: Hamburger menu, single column forms, horizontal scroll for tables

---

## Critical UX Patterns

1. **Searchable Dropdowns**: All vehicle/category selectors with type-ahead
2. **Inline Editing**: Quick edit in tables where appropriate (quantity, price)
3. **Bulk Actions**: Checkbox selection for multi-item operations
4. **Export Buttons**: Consistent placement top-right of tables (Excel/PDF icons)
5. **Auto-save Indicators**: Subtle confirmation for draft states
6. **Loading States**: Skeleton screens for tables, spinners for actions
7. **Empty States**: Helpful illustrations and "Add First Item" CTAs
8. **Audit Trail**: Expandable row details showing change history

---

## Images

**No hero images or marketing imagery required**. This is a pure business application.

**Icons Only**: Use Heroicons (via CDN) for:
- Navigation icons
- Action buttons (edit, delete, export)
- Status indicators
- Empty state illustrations