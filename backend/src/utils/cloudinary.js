import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import 'dotenv/config';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: async (req, file) => {
    return {
      folder: 'onboarding_documents',
      resource_type: 'auto', // Allow mixed PDF and image formats
      public_id: `lead_${Date.now()}_${Math.floor(Math.random() * 1000)}_${file.originalname.split('.')[0]}`
    };
  }
});

export { cloudinary, storage };