# AIU Kitchen Renewal System

A full-stack web application for managing kitchen membership renewals and fridge allocations at AIU (Albukhary International University).

![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![Prisma](https://img.shields.io/badge/Prisma-7.2-2D3748?style=flat-square&logo=prisma)
![MariaDB](https://img.shields.io/badge/MariaDB-10.x-003545?style=flat-square&logo=mariadb)

## Features

### Student Portal
- **Membership Management** - View, renew, and manage kitchen membership
- **Payment System** - Submit payments via Touch 'n Go eWallet with QR code
- **Fridge Allocation** - Apply for and manage fridge slots
- **Digital Membership Card** - View membership status and expiry
- **Payment History** - Track all payment submissions

### Admin Dashboard
- **Payment Verification** - Review and approve/reject student payments
- **Membership Management** - View all memberships by gender (Male/Female MPH)
- **Fridge Management** - Manage fridges, groups, and slot allocations
- **Student Management** - View and manage student accounts
- **Reports & Analytics** - Generate reports on memberships and payments
- **Announcements** - Create announcements for students
- **System Settings** - Configure system parameters

### Key Features
- Gender-segregated Multi-Purpose Hall (MPH) support
- Renewal window system (renew within 7 days before expiry)
- Grace period for expired memberships (3 days)
- Real-time slot availability tracking

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Frontend:** React 19, Tailwind CSS 4, shadcn/ui
- **Database:** MariaDB with Prisma ORM 7.2
- **Authentication:** NextAuth.js v5 (JWT strategy)
- **Validation:** Zod
- **UI Components:** Radix UI primitives

## Prerequisites

- Node.js 18+
- MariaDB 10.x or MySQL 8.x
- npm or yarn

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/MahianFerdous/aiu-kitchen-system.git
cd aiu-kitchen-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Database - MariaDB
DATABASE_URL="mysql://root@localhost:3306/aiu_kitchen_system"

# NextAuth
NEXTAUTH_SECRET="generate-a-random-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"

# App
NODE_ENV="development"
```

### 4. Set up the database

Create the database:

```sql
CREATE DATABASE aiu_kitchen_system;
```

Push the schema to the database:

```bash
npx prisma db push --url "mysql://root@localhost:3306/aiu_kitchen_system"
```

Generate Prisma client:

```bash
npx prisma generate
```

### 5. Seed the database (optional)

```bash
npx tsx prisma/seed.ts
```

This creates:
- Demo admin account
- Membership types
- Sample fridges and groups
- Demo student accounts

### 6. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Default Credentials

After seeding, you can log in with:

**Admin:**
- Email: `admin@aiu.edu.my`
- Password: `admin123`

**Student (Male):**
- Email: `ahmad@aiu.edu.my`
- Password: `student123`

**Student (Female):**
- Email: `siti@aiu.edu.my`
- Password: `student123`

## Project Structure

```
aiu-kitchen-system/
├── app/
│   ├── (auth)/           # Authentication pages (login, register)
│   ├── (student)/        # Student portal pages
│   ├── admin/            # Admin dashboard pages
│   └── api/              # API routes
├── components/
│   ├── admin/            # Admin-specific components
│   ├── auth/             # Authentication components
│   ├── shared/           # Shared components
│   ├── student/          # Student-specific components
│   └── ui/               # shadcn/ui components
├── lib/
│   ├── constants/        # App constants (pricing, status)
│   ├── validations/      # Zod validation schemas
│   ├── auth.ts           # NextAuth configuration
│   └── prisma.ts         # Prisma client
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Database seeder
└── types/                # TypeScript type definitions
```

## API Endpoints

### Authentication
- `POST /api/auth/[...nextauth]` - NextAuth endpoints

### Memberships
- `GET /api/memberships` - List memberships
- `POST /api/memberships` - Create/renew membership
- `GET /api/memberships/my` - Get current user's memberships

### Payments
- `GET /api/payments` - List payments
- `POST /api/payments` - Submit payment
- `POST /api/payments/[id]/validate` - Approve/reject payment (admin)

### Fridges
- `GET /api/fridges` - List fridges
- `POST /api/fridge/apply` - Apply for fridge slot
- `GET /api/fridge/my-allocation` - Get current allocation

### Admin
- `GET /api/students` - List students
- `GET /api/admins` - List admins
- `GET /api/stats` - Dashboard statistics

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Database ORM by [Prisma](https://www.prisma.io/)
