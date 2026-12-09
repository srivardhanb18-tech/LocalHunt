import { Router } from "express";
import {
  createVendorLocation,
  getVendorLocations,
  updateVendorLocation,
  deleteVendorLocation,
  createProduct,
  getVendorProducts,
  updateProduct,
  deleteProduct,
  getVendorReviews,
  respondToReview,
  getVendorStats
} from "../controllers/vendorController";

const router = Router();

// Location Management Routes
router.post("/:vendorId/locations", createVendorLocation);
router.get("/:vendorId/locations", getVendorLocations);
router.put("/:vendorId/locations/:locationId", updateVendorLocation);
router.delete("/:vendorId/locations/:locationId", deleteVendorLocation);

// Product Management Routes
router.post("/:vendorId/products", createProduct);
router.get("/:vendorId/products", getVendorProducts);
router.put("/:vendorId/products/:productId", updateProduct);
router.delete("/:vendorId/products/:productId", deleteProduct);

// Reviews Management Routes
router.get("/:vendorId/reviews", getVendorReviews);
router.post("/:vendorId/reviews/:reviewId/respond", respondToReview);

// Dashboard Statistics
router.get("/:vendorId/stats", getVendorStats);

export default router;
