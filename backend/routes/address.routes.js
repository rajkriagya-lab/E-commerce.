import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { authorized } from "../middleware/authorized.middleware.js";
import {
  createAddress,
  deleteAddress,
  getAddress,
  setDefaultAddress,
  updateAddress,
} from "../controller/adderss.controller.js";

const router = express.Router();
router.use(protect, authorized("CUSTOMER", "SELLER"));
router.post("/", createAddress);
router.get("/", getAddress);
router.patch("/:id", updateAddress);
router.delete("/:id", deleteAddress);
router.patch("/:id/default", setDefaultAddress);

export default router;
