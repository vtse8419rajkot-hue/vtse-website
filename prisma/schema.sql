-- VTSE Database Schema (libsql/SQLite)

CREATE TABLE IF NOT EXISTS "Admin" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "email" TEXT UNIQUE,
  "passwordHash" TEXT,
  "accessCode" TEXT,
  "last_login_at" INTEGER,
  "last_login_ip" TEXT
);

CREATE TABLE IF NOT EXISTS "Category" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "description" TEXT,
  "icon" TEXT,
  "color" TEXT,
  "logoUrl" TEXT,
  "parentCategoryId" TEXT
);

CREATE TABLE IF NOT EXISTS "Product" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "model" TEXT,
  "shortDesc" TEXT,
  "fullDesc" TEXT,
  "mainCategoryId" TEXT,
  "subcategoryId" TEXT,
  "images" TEXT,
  "arImages" TEXT,
  "youtubeUrl" TEXT,
  "videoUrl" TEXT,
  "techSpecs" TEXT,
  "keyFeatures" TEXT,
  "capacity" TEXT,
  "weight" TEXT,
  "dimensions" TEXT,
  "power" TEXT,
  "warranty" TEXT,
  "brochureUrl" TEXT,
  "stockStatus" TEXT,
  "badge" TEXT,
  "featured" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1,
  "viewCount" INTEGER DEFAULT 0,
  "rating" REAL DEFAULT 4.5,
  "seoHashtags" TEXT,
  "relatedFrom" TEXT,
  "relatedTo" TEXT
);

CREATE TABLE IF NOT EXISTS "RelatedProduct" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT,
  "relatedId" TEXT
);

CREATE TABLE IF NOT EXISTS "SiteContent" (
  "id" TEXT PRIMARY KEY,
  "sectionAlignments" TEXT
);

CREATE TABLE IF NOT EXISTS "CustomSection" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT,
  "subtitle" TEXT,
  "content" TEXT,
  "image" TEXT,
  "imagePosition" TEXT,
  "bgStyle" TEXT,
  "layout" TEXT,
  "insertAfter" TEXT,
  "position" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "Faq" (
  "id" TEXT PRIMARY KEY,
  "question" TEXT,
  "answer" TEXT,
  "category" TEXT,
  "order" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "Review" (
  "id" TEXT PRIMARY KEY,
  "customerName" TEXT,
  "companyName" TEXT,
  "rating" INTEGER,
  "displayRating" INTEGER,
  "reviewText" TEXT,
  "email" TEXT,
  "mobile" TEXT,
  "city" TEXT,
  "approved" INTEGER DEFAULT 0,
  "source" TEXT
);

CREATE TABLE IF NOT EXISTS "CartRequest" (
  "id" TEXT PRIMARY KEY,
  "customerName" TEXT,
  "companyName" TEXT,
  "mobile" TEXT,
  "email" TEXT,
  "gstNumber" TEXT,
  "items" TEXT,
  "totalItems" INTEGER,
  "status" TEXT DEFAULT 'pending',
  "adminNotes" TEXT
);

CREATE TABLE IF NOT EXISTS "SocialPost" (
  "id" TEXT PRIMARY KEY,
  "platform" TEXT,
  "caption" TEXT,
  "imageUrl" TEXT,
  "scheduledAt" INTEGER,
  "postedAt" INTEGER,
  "status" TEXT
);

CREATE TABLE IF NOT EXISTS "SeoSetting" (
  "id" TEXT PRIMARY KEY,
  "pageKey" TEXT UNIQUE,
  "pageName" TEXT,
  "seoTitle" TEXT,
  "metaDescription" TEXT,
  "focusKeyword" TEXT,
  "canonicalUrl" TEXT,
  "robotsIndex" INTEGER DEFAULT 1,
  "robotsFollow" INTEGER DEFAULT 1,
  "ogTitle" TEXT,
  "ogDescription" TEXT,
  "ogImage" TEXT,
  "twitterCard" TEXT,
  "twitterTitle" TEXT,
  "twitterDescription" TEXT,
  "slug" TEXT,
  "ga4Id" TEXT,
  "gtmId" TEXT,
  "searchConsoleVerification" TEXT,
  "bingVerification" TEXT,
  "fbPixelId" TEXT,
  "faqSchema" TEXT
);

CREATE TABLE IF NOT EXISTS "Redirect" (
  "id" TEXT PRIMARY KEY,
  "fromUrl" TEXT,
  "toUrl" TEXT,
  "redirectType" TEXT,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "Blog" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT,
  "subtitle" TEXT,
  "excerpt" TEXT,
  "content" TEXT,
  "images" TEXT,
  "videoUrl" TEXT,
  "youtubeUrl" TEXT,
  "machineName" TEXT,
  "machineModel" TEXT,
  "specs" TEXT,
  "features" TEXT,
  "author" TEXT,
  "tags" TEXT,
  "featured" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1,
  "viewCount" INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "Client" (
  "id" TEXT PRIMARY KEY,
  "companyName" TEXT,
  "logo" TEXT,
  "shortDesc" TEXT,
  "fullDesc" TEXT,
  "website" TEXT,
  "industry" TEXT,
  "location" TEXT,
  "established" TEXT,
  "testimonial" TEXT,
  "order" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "SocialLink" (
  "id" TEXT PRIMARY KEY,
  "platform" TEXT,
  "url" TEXT,
  "icon" TEXT,
  "color" TEXT,
  "active" INTEGER DEFAULT 1,
  "order" INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "AITraining" (
  "id" TEXT PRIMARY KEY,
  "question" TEXT,
  "answer" TEXT,
  "language" TEXT,
  "keywords" TEXT,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "Certificate" (
  "id" TEXT PRIMARY KEY,
  "title" TEXT,
  "description" TEXT,
  "image" TEXT,
  "issuer" TEXT,
  "date" TEXT,
  "order" INTEGER DEFAULT 0,
  "active" INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "FooterContact" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "phone" TEXT,
  "role" TEXT,
  "whatsappNumber" TEXT,
  "email" TEXT,
  "active" INTEGER DEFAULT 1,
  "order" INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "QuoteRequest" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT,
  "company" TEXT,
  "email" TEXT,
  "mobile" TEXT,
  "gst" TEXT,
  "city" TEXT,
  "message" TEXT,
  "productId" TEXT,
  "status" TEXT DEFAULT 'pending'
);
