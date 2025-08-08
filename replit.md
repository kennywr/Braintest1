# Cognitive Check - Professional Cognitive Testing Suite

## Overview

Cognitive Check is a React-based web application designed for professional cognitive testing and tracking. The application provides a suite of cognitive assessments including reaction time tests, working memory evaluations, and cognitive flexibility measurements. All test data is stored locally on the user's device for privacy, with comprehensive tracking and visualization of performance over time.

The application features a clean, professional interface built with modern web technologies and focuses on providing accurate, reliable cognitive assessments for personal tracking and monitoring.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **UI Library**: Radix UI components with shadcn/ui design system for consistent, accessible interface components
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **State Management**: React Query (@tanstack/react-query) for server state management and caching
- **Form Handling**: React Hook Form with Zod validation for type-safe form processing
- **Charts/Visualization**: Recharts library for rendering test performance data and trends

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for HTTP server
- **Language**: TypeScript throughout the entire stack for consistency and type safety
- **API Design**: RESTful API structure with /api prefix for all endpoints
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)
- **Build System**: Vite for development and production builds, esbuild for server bundling

### Data Storage Solutions
- **Primary Database**: PostgreSQL for persistent data storage
- **ORM**: Drizzle ORM with code-first schema definition and migration support
- **Local Storage**: Browser localStorage for client-side test results and preferences
- **Session Store**: PostgreSQL-backed session storage for user authentication state

### Authentication and Authorization
- **Strategy**: Session-based authentication using Express sessions
- **User Management**: Custom user schema with username/password authentication
- **Security**: Password hashing and secure session management
- **Privacy**: Local-first approach with optional server synchronization

### Development and Build Tools
- **Development Server**: Vite with Hot Module Replacement (HMR)
- **Type Checking**: TypeScript compiler with strict mode enabled
- **Linting/Formatting**: ESLint and Prettier for code quality
- **Database Migrations**: Drizzle Kit for schema migrations and database management
- **Path Aliases**: Configured path mapping for clean imports (@/, @shared/, etc.)

## External Dependencies

### Core Framework Dependencies
- **@tanstack/react-query**: Data fetching, caching, and synchronization
- **drizzle-orm**: Type-safe database ORM for PostgreSQL operations
- **@neondatabase/serverless**: Serverless PostgreSQL driver for database connectivity

### UI and Styling Libraries
- **@radix-ui/react-***: Comprehensive collection of accessible UI primitives (dialog, dropdown, tabs, etc.)
- **tailwindcss**: Utility-first CSS framework for styling
- **class-variance-authority**: Type-safe utility for managing component variants
- **clsx**: Conditional className utility for dynamic styling

### Form and Validation
- **react-hook-form**: Performant form library with minimal re-renders
- **@hookform/resolvers**: Validation resolvers for form integration
- **zod**: Type-safe schema validation library
- **drizzle-zod**: Integration between Drizzle ORM and Zod validation

### Data Visualization
- **recharts**: React charting library for test performance visualization
- **date-fns**: Date manipulation and formatting utilities

### Development Tools
- **vite**: Fast build tool and development server
- **@vitejs/plugin-react**: React support for Vite
- **tsx**: TypeScript execution environment for Node.js
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **@replit/vite-plugin-cartographer**: Replit-specific development tooling

### Database and Session Management
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **drizzle-kit**: Database migration and schema management tool

The application follows a monorepo structure with shared types and utilities, enabling type safety across the full stack while maintaining clear separation between client and server concerns.