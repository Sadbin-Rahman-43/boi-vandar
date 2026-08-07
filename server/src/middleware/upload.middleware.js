/**
 * Multer configuration for book cover image uploads.
 * Stores files in server/uploads/ with unique filenames (Date.now()-original),
 * accepts only image mime types, caps size at 5MB.
 */
const multer = require('multer')
const path = require('path')

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')
    cb(null, `${Date.now()}-${sanitized}`)
  },
})

function fileFilter(req, file, cb) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Only image files (jpeg, png, webp, gif) are allowed.'))
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
})

module.exports = upload
