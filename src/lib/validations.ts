import { z } from "zod";

// Quote request validation
export const quoteSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  mobile: z.string().regex(/^[0-9+\-\s]{10,15}$/, "Valid mobile number required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  company: z.string().max(100).optional(),
  gst: z.string().max(20).optional(),
  city: z.string().max(100).optional(),
  message: z.string().max(1000).optional(),
});

// Cart lead validation
export const cartLeadSchema = z.object({
  name: z.string().max(100).optional(),
  mobile: z.string().regex(/^[0-9+\-\s]{10,15}$/, "Valid mobile number required"),
  message: z.string().max(500).optional(),
});

// Product validation
export const productSchema = z.object({
  name: z.string().min(1, "Name required").max(200),
  model: z.string().max(50).optional(),
  shortDesc: z.string().max(500).optional(),
  capacity: z.string().max(100).optional(),
  power: z.string().max(100).optional(),
  warranty: z.string().max(100).optional(),
  stockStatus: z.string().max(50).optional(),
  rating: z.number().min(0).max(5).optional(),
});

// Category validation
export const categorySchema = z.object({
  name: z.string().min(1, "Name required").max(100),
  description: z.string().max(500).optional(),
  icon: z.string().max(50).optional(),
  color: z.string().max(50).optional(),
  parentCategoryId: z.string().max(100).optional(),
});

// Review/Feedback validation
export const reviewSchema = z.object({
  rating: z.number().min(1).max(5),
  message: z.string().max(1000).optional(),
  name: z.string().max(100).optional(),
  email: z.string().email().optional().or(z.literal("")),
});
