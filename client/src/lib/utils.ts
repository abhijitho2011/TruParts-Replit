import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("en-IN").format(num);
}

export function calculateGstFromInclusive(
  inclusivePrice: string | number,
  gstPercent: string | number
): { taxableAmount: number; cgst: number; sgst: number; total: number } {
  const price = typeof inclusivePrice === "string" ? parseFloat(inclusivePrice) : inclusivePrice;
  const gst = typeof gstPercent === "string" ? parseFloat(gstPercent) : gstPercent;
  
  // Round price to 2 decimal places first to avoid floating point issues
  const roundedPrice = Math.round(price * 100) / 100;
  
  // Calculate taxable amount and round it
  const taxableAmount = Math.round((roundedPrice / (1 + gst / 100)) * 100) / 100;
  
  // Calculate total GST as the difference (ensures it adds back correctly)
  const totalGst = Math.round((roundedPrice - taxableAmount) * 100) / 100;
  
  // Split GST into CGST and SGST, ensuring they add up to totalGst
  const cgst = Math.round((totalGst / 2) * 100) / 100;
  const sgst = Math.round((totalGst - cgst) * 100) / 100; // Use remainder to avoid rounding errors
  
  return {
    taxableAmount,
    cgst,
    sgst,
    total: roundedPrice,
  };
}

export function getCurrentFinancialYear(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  if (month >= 3) {
    return `${year}-${(year + 1).toString().slice(-2)}`;
  } else {
    return `${year - 1}-${year.toString().slice(-2)}`;
  }
}

export function getStockStatus(quantity: number, reorderLevel: number): "in" | "low" | "out" {
  if (quantity <= 0) return "out";
  if (quantity <= reorderLevel) return "low";
  return "in";
}

export function getStockStatusColor(status: "in" | "low" | "out"): string {
  switch (status) {
    case "in":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
    case "low":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400";
    case "out":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
  }
}
