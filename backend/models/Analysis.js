const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  scanType: {
    type: String,
    required: true,
    enum: ['X-Ray', 'MRI', 'CT Scan', 'Ultrasound', 'PET Scan', 'Mammography', 'Bone Density', 'Angiography']
  },
  imageUrl: {
    type: String,
    required: true
  },
  imagePath: {
    type: String,
    required: true
  },
  aiAnalysis: {
    findings: String,
    diagnosis: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high']
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100
    },
    recommendations: [String],
    abnormalities: [String],
    normalAspects: [String],
    followUp: String,
    urgency: {
      type: String,
      enum: ['routine', 'urgent', 'emergency']
    }
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  notes: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date
});

module.exports = mongoose.model('Analysis', analysisSchema);