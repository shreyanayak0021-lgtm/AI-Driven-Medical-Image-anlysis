const express = require('express');
const path = require('path');

const router = express.Router();

// @route   GET /api/uploads/:filename
// @desc    Serve uploaded files
// @access  Private (will be protected by auth middleware in main app)
router.get('/:filename', (req, res) => {
  const filePath = path.join(__dirname, '../uploads', req.params.filename);

  // Check if file exists
  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ message: 'File not found' });
    }
  });
});

module.exports = router;