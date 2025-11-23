import Url from "../models/Url.js";
import { nanoid } from "nanoid";

export const createShortUrl = async (req, res) => {
    try {
        const { original } = req.body;

        if (!original) return res.status(400).json({ message: "URL required" });

        const shortCode = nanoid(6);
        const shortUrl = `${req.protocol}://${req.get("host")}/${shortCode}`;

        const newUrl = await Url.create({
            original,
            shortCode,
            shortUrl
        });

        res.json(newUrl);
    } catch (error) {
        res.status(500).json({ message: "Error creating short URL", error });
    }
};

export const getAllUrls = async (req, res) => {
    try {
        const urls = await Url.find().sort({ createdAt: -1 });
        res.json(urls);
    } catch (error) {
        res.status(500).json({ message: "Error fetching URLs", error });
    }
};

export const deleteUrl = async (req, res) => {
    try {
        const { id } = req.params;

        let deleted = null;
        if (id.match(/^[0-9a-fA-F]{24}$/)) {
            deleted = await Url.findByIdAndDelete(id);
        }

        // If not deleted by _id, try by shortCode
        if (!deleted) {
            deleted = await Url.findOneAndDelete({ shortCode: id });
        }

        if (!deleted) {
            return res.status(404).json({ message: "URL not found to delete" });
        }

        return res.json({ message: "Deleted", deleted });
    } catch (error) {
        console.error("deleteUrl error:", error);
        res.status(500).json({ message: "Error deleting URL", error: error.message });
    }
};

export const redirectUrl = async (req, res) => {
    try {
        const { code } = req.params;

        const urlData = await Url.findOne({ shortCode: code });

        if (!urlData) return res.status(404).json({ message: "URL not found" });

        urlData.clicks += 1;
        await urlData.save();

        return res.redirect(urlData.original);
    } catch (error) {
        res.status(500).json({ message: "Error redirecting", error });
    }
};
