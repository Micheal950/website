import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { protect, adminOnly, AuthRequest } from '../middleware/auth';

const router = Router();
const uploadDir = process.env.UPLOAD_DIR || 'uploads';

// Ensure standard subdirectories exist
const subDirs = ['profiles', 'courses', 'videos', 'pdfs'];
subDirs.forEach(sub => {
  const dirPath = path.join(uploadDir, sub);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// Configure disk storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let sub = 'profiles';
    if (file.fieldname === 'course') sub = 'courses';
    else if (file.fieldname === 'video') sub = 'videos';
    else if (file.fieldname === 'pdf') sub = 'pdfs';
    
    cb(null, path.join(uploadDir, sub));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// File filter validations
const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max size limit (primarily for videos)
  },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|mp4|mkv|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Supported formats: Images (JPEG/PNG/GIF), Videos (MP4/MKV), or PDFs.'));
    }
  }
});

// Route for generic files (only Admins can upload courses/videos/pdfs)
router.post(
  '/',
  protect,
  (req: AuthRequest, res: Response, next) => {
    // Determine target fieldname
    // Admin uploads: "course", "video", "pdf"
    // Student or Admin upload: "profile"
    const isProfileUpload = req.headers['x-upload-type'] === 'profile';
    if (!isProfileUpload && (!req.user || req.user.role !== 'ADMIN')) {
      res.status(403).json({ status: 'error', message: 'Access denied. Admin privileges required.' });
      return;
    }
    next();
  },
  (req, res) => {
    const uploadMiddleware = upload.fields([
      { name: 'profile', maxCount: 1 },
      { name: 'course', maxCount: 1 },
      { name: 'video', maxCount: 1 },
      { name: 'pdf', maxCount: 1 }
    ]);

    uploadMiddleware(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ status: 'error', message: `Upload error: ${err.message}` });
      } else if (err) {
        return res.status(400).json({ status: 'error', message: err.message });
      }

      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      let fileUrl = '';
      let fieldMatched = '';

      if (files?.profile?.[0]) {
        fileUrl = `/uploads/profiles/${files.profile[0].filename}`;
        fieldMatched = 'profile';
      } else if (files?.course?.[0]) {
        fileUrl = `/uploads/courses/${files.course[0].filename}`;
        fieldMatched = 'course';
      } else if (files?.video?.[0]) {
        fileUrl = `/uploads/videos/${files.video[0].filename}`;
        fieldMatched = 'video';
      } else if (files?.pdf?.[0]) {
        fileUrl = `/uploads/pdfs/${files.pdf[0].filename}`;
        fieldMatched = 'pdf';
      }

      if (!fileUrl) {
        return res.status(400).json({ status: 'error', message: 'No file uploaded.' });
      }

      res.status(200).json({
        status: 'success',
        message: 'File uploaded successfully',
        url: fileUrl,
        type: fieldMatched
      });
    });
  }
);

export default router;
