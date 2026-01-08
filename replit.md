# TruParts ERP

## Overview

TruParts ERP is a production-ready enterprise resource planning system built for an Indian car-parts wholesale business specializing in German car parts. The system handles inventory management, sales invoicing, party (customer/supplier) management, and financial accounting with full GST compliance for India.

Key business features:
- Vehicle hierarchy management (Make → Model → Variant)
- Product catalog with SKU tracking and stock management
- Sales invoicing with backward GST calculation (tax-inclusive pricing)
- Party ledger and payment tracking
- Multi-account financial management (cash/bank)
- Indian Rupee (₹ INR) currency formatting

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, bundled via Vite
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query for server state, React Hook Form for forms
- **UI Components**: Shadcn/UI with Radix primitives, styled with Tailwind CSS
- **Design System**: Enterprise-focused with high information density, Inter font family
- **Theme**: Light/dark mode support with CSS variables

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Style**: RESTful JSON APIs
- **Structure**: Single routes file with storage abstraction layer
- **Build**: esbuild for production bundling, tsx for development

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod
- **Migrations**: Drizzle Kit with `drizzle-kit push` for schema sync

### Database Schema Design
The schema follows hierarchical patterns:
- **Vehicle Hierarchy**: Makes → Models → Variants (one-to-many relationships)
- **Category Hierarchy**: Categories → SubCategories
- **Product Structure**: Products → SKUs with brand associations
- **Financial**: Parties, Accounts, Invoices, InvoiceItems, Payments

### Key Design Decisions
1. **Shared Schema**: TypeScript types are shared between frontend and backend via `@shared/*` path alias
2. **Tax-Inclusive Pricing**: All prices stored as tax-inclusive, GST calculated backward per Indian standards
3. **Storage Abstraction**: Database operations go through `server/storage.ts` interface for testability
4. **Server-Side Calculations**: All accounting calculations performed server-side for accuracy
5. **Role-Based Access Control**: All API routes protected with `requirePermission` middleware

### Security Architecture
- **Authentication**: Session-based auth with express-session, bcrypt password hashing
- **Authorization**: RBAC with permission matrix (23 modules × 4 actions: canView, canCreate, canEdit, canDelete)
- **Protected Routes**: All `/api/*` business routes require auth + specific permissions
- **Public Routes**: `/api/auth/*` (login/session), `/public/*` (catalogue sharing) remain unprotected
- **Default Roles**: Admin (full access), Manager, Counter Sales, Marketing (isSystemRole=true cannot be deleted)
- **Default Admin**: login: `admin@truparts.in`, password: `admin123` (should be changed in production)
- **Session**: httpOnly cookies with 24-hour expiry, secure flag in production

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components (Shadcn)
    pages/        # Route pages
    lib/          # Utilities (queryClient, theme, utils)
    hooks/        # Custom React hooks
server/           # Express backend
  index.ts        # Server entry point
  routes.ts       # API route definitions
  storage.ts      # Database operations
  db.ts           # Database connection
shared/           # Shared code
  schema.ts       # Drizzle schema and types
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database via `DATABASE_URL` environment variable
- **Connection**: pg Pool with Drizzle ORM

### Third-Party Libraries
- **UI**: Radix UI primitives, Lucide icons, Embla Carousel
- **Forms**: React Hook Form with Zod resolver
- **Dates**: date-fns for date formatting
- **State**: TanStack Query for async state management

### Development Tools
- **Replit Plugins**: vite-plugin-runtime-error-modal, vite-plugin-cartographer (dev only)
- **TypeScript**: Strict mode with bundler module resolution