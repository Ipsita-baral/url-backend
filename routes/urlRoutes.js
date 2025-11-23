import express from "express";
import {
  createShortUrl,
  getAllUrls,
  deleteUrl,
  redirectUrl,
} from "../controllers/urlController.js";

const router = express.Router();

router.post("/create", createShortUrl);
router.get("/list", getAllUrls);
router.delete("/:id", deleteUrl);
router.get("/r/:code", redirectUrl); // IMPORTANT → redirection

export default router;
