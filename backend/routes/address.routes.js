import express from "express"
import { protect } from "../middleware/auth.middleware"
import { authorized } from "../middleware/authorized.middleware"
import { createAddress, deleteAddress, getAddress, setDefaultAddress, updateAddress } from "../controller/adderss.controller";

const routes = express.Router();

routes.post("/create", protect, authorized("CUSTOMER"), createAddress);
routes.get("/my", protect, authorized("CUSTOMER"), getAddress);
routes.put("/updated/:id", protect, authorized("CUSTOMER"), updateAddress);
routes.delete("/delete/:id", protect, authorized("CUSTOMER"), deleteAddress);
routes.patch("/default", protect, authorized("CUSTOMER"), setDefaultAddress);

export default routes;