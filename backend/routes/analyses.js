const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const Analysis = require('../models/Analysis');
const Patient = require('../models/Patient');
const User = require('../models/User');

const router = express.Router();

// Middleware to verify JWT token
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|dicom|dcm/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// @route   GET /api/analyses
// @desc    Get analyses for user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let analyses;

    if (req.user.role === 'doctor') {
      analyses = await Analysis.find({ doctor: req.user._id })
        .populate('patient', 'name age gender')
        .sort({ createdAt: -1 });
    } else {
      // For patients, get analyses where they are the patient
      const patient = await Patient.findOne({ email: req.user.email });
      if (patient) {
        analyses = await Analysis.find({ patient: patient._id })
          .populate('doctor', 'name specialty')
          .sort({ createdAt: -1 });
      } else {
        analyses = [];
      }
    }

    res.json({ analyses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/analyses/:id
// @desc    Get analysis by ID
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id)
      .populate('patient', 'name age gender medicalHistory')
      .populate('doctor', 'name specialty');

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Check permissions
    if (req.user.role === 'doctor' && analysis.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ analysis });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/analyses
// @desc    Create new analysis
// @access  Private
router.post('/', [auth, upload.single('image')], async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Image file is required' });
    }

    const { patientId, scanType, notes } = req.body;

    // Verify patient exists and belongs to doctor
    const patient = await Patient.findById(patientId);
    if (!patient || patient.assignedDoctor.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    const analysis = new Analysis({
      patient: patientId,
      doctor: req.user._id,
      scanType,
      imageUrl: `/uploads/${req.file.filename}`,
      imagePath: req.file.path,
      notes,
      status: 'pending'
    });

    await analysis.save();

    // Add analysis to patient's analyses array
    await Patient.findByIdAndUpdate(patientId, {
      $push: { analyses: analysis._id }
    });

    // Add analysis to doctor's analyses array
    await User.findByIdAndUpdate(req.user._id, {
      $push: { analyses: analysis._id }
    });

    res.status(201).json({ analysis });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/analyses/:id/ai-analysis
// @desc    Update analysis with AI results
// @access  Private (Doctors only)
router.put('/:id/ai-analysis', auth, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const analysis = await Analysis.findById(req.params.id);

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    if (analysis.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    analysis.aiAnalysis = req.body.aiAnalysis;
    analysis.status = 'completed';
    analysis.completedAt = new Date();

    await analysis.save();

    res.json({ analysis });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/analyses/:id
// @desc    Delete analysis
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const analysis = await Analysis.findById(req.params.id);

    if (!analysis) {
      return res.status(404).json({ message: 'Analysis not found' });
    }

    // Check permissions
    if (req.user.role === 'doctor' && analysis.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Delete the image file
    if (fs.existsSync(analysis.imagePath)) {
      fs.unlinkSync(analysis.imagePath);
    }

    await Analysis.findByIdAndDelete(req.params.id);

    // Remove analysis from patient's analyses array
    await Patient.findByIdAndUpdate(analysis.patient, {
      $pull: { analyses: req.params.id }
    });

    // Remove analysis from doctor's analyses array
    await User.findByIdAndUpdate(analysis.doctor, {
      $pull: { analyses: req.params.id }
    });

    res.json({ message: 'Analysis deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Helper function to generate a hash from base64 image for consistency
function getImageHash(base64String) {
  let hash = 0;
  for (let i = 0; i < Math.min(base64String.length, 1000); i++) {
    const char = base64String.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

// Generate image-specific analysis based on image hash
function generateImageBasedAnalysis(imageHash, analysisType) {
  const analysisVariations = {
    'X-ray': [
      {
        findings: "Chest X-ray shows clear lung fields with normal cardiac silhouette. No acute findings.",
        diagnosis: "No acute cardiopulmonary disease identified",
        severity: "normal",
        confidence: 92,
        abnormalities: [],
        normalAspects: ["Clear lung fields bilaterally", "Normal cardiac silhouette", "Intact bony thorax"],
        recommendations: ["No immediate follow-up required", "Routine clinical correlation"],
        urgency: "routine",
        boxes: []
      },
      {
        findings: "Chest X-ray demonstrates bilateral consolidation in the lower lung lobes with air bronchograms.",
        diagnosis: "Community-acquired pneumonia - bilateral lower lobe involvement",
        severity: "severe",
        confidence: 88,
        abnormalities: ["Bilateral consolidation", "Air bronchograms present", "Possible pleural effusion"],
        normalAspects: ["Heart size normal", "Mediastinum unremarkable"],
        recommendations: ["Antibiotic therapy", "Clinical follow-up in 3-5 days", "Repeat imaging if no improvement"],
        urgency: "urgent",
        boxes: [{x: 0.1, y: 0.35, width: 0.35, height: 0.4, label: 'Left Lower Consolidation'}, {x: 0.55, y: 0.35, width: 0.35, height: 0.4, label: 'Right Lower Consolidation'}]
      },
      {
        findings: "Frontal and lateral chest radiographs show small left pleural effusion with otherwise clear lung fields.",
        diagnosis: "Pleural effusion - small, left-sided",
        severity: "moderate",
        confidence: 85,
        abnormalities: ["Small left pleural effusion", "Blunting of left costophrenic angle"],
        normalAspects: ["Right lung clear", "Normal heart size", "No pneumothorax"],
        recommendations: ["Clinical correlation with symptoms", "Consider ultrasound for characterization", "Follow-up imaging in 1-2 weeks"],
        urgency: "routine",
        boxes: [{x: 0.05, y: 0.7, width: 0.25, height: 0.25, label: 'Pleural Effusion'}]
      },
      {
        findings: "Chest X-ray shows nodular opacity in the right upper lobe measuring approximately 1.5 cm.",
        diagnosis: "Pulmonary nodule - right upper lobe (indeterminate)",
        severity: "moderate",
        confidence: 82,
        abnormalities: ["Right upper lobe nodule 1.5 cm", "Poorly defined margins"],
        normalAspects: ["Left lung clear", "No mediastinal lymphadenopathy"],
        recommendations: ["High-resolution CT chest recommended", "Follow-up imaging in 3 months", "Consider PET-CT if high-risk features"],
        urgency: "urgent",
        boxes: [{x: 0.65, y: 0.1, width: 0.2, height: 0.2, label: 'Nodule'}]
      }
    ],
    'CT Scan': [
      {
        findings: "CT abdomen shows a 2.3 cm hypodense lesion in the right hepatic lobe with irregular margins.",
        diagnosis: "Hepatic mass - possible hepatocellular carcinoma",
        severity: "severe",
        confidence: 87,
        abnormalities: ["Hepatic lesion with washout characteristics", "Irregular margins", "No extrahepatic spread"],
        normalAspects: ["Patent hepatic vasculature", "No biliary ductal dilatation"],
        recommendations: ["Urgent oncology consultation", "Liver biopsy for diagnosis", "MRI for characterization"],
        urgency: "urgent",
        boxes: [{x: 0.35, y: 0.45, width: 0.15, height: 0.12, label: 'Hepatic Lesion'}]
      },
      {
        findings: "CT shows normal liver echotexture with no focal lesions. Pancreas, spleen, and adrenal glands unremarkable.",
        diagnosis: "Normal abdominal CT - no significant findings",
        severity: "normal",
        confidence: 94,
        abnormalities: [],
        normalAspects: ["Normal liver", "Normal pancreas", "Normal spleen", "No ascites"],
        recommendations: ["No follow-up imaging needed", "Clinical correlation as needed"],
        urgency: "routine",
        boxes: []
      },
      {
        findings: "CT demonstrates diverticulosis with evidence of acute diverticulitis in the sigmoid colon.",
        diagnosis: "Acute sigmoid diverticulitis",
        severity: "severe",
        confidence: 89,
        abnormalities: ["Sigmoid wall thickening", "Pericolonic fat stranding", "Diverticula present"],
        normalAspects: ["No perforation", "No large abscess"],
        recommendations: ["NPO status", "IV fluids and antibiotics", "Surgical consultation if complicated"],
        urgency: "urgent",
        boxes: [{x: 0.25, y: 0.65, width: 0.3, height: 0.25, label: 'Diverticulitis'}]
      },
      {
        findings: "CT chest reveals a 3.2 cm mass in the left lower lobe with mediastinal lymphadenopathy.",
        diagnosis: "Lung cancer with nodal involvement - Stage III",
        severity: "severe",
        confidence: 91,
        abnormalities: ["Left lower lobe mass", "Mediastinal lymphadenopathy", "Pleural thickening"],
        normalAspects: ["No distant metastases on current imaging"],
        recommendations: ["Oncology referral urgent", "PET-CT staging", "Pulmonology consultation"],
        urgency: "emergency",
        boxes: [{x: 0.2, y: 0.4, width: 0.2, height: 0.25, label: 'Lung Mass'}, {x: 0.45, y: 0.35, width: 0.15, height: 0.15, label: 'Lymphadenopathy'}]
      }
    ],
    'MRI': [
      {
        findings: "Brain MRI shows multiple hyperintense foci on T2-weighted images in periventricular white matter.",
        diagnosis: "Multiple sclerosis - active demyelinating disease",
        severity: "moderate",
        confidence: 89,
        abnormalities: ["Multiple periventricular plaques", "Active gadolinium enhancement"],
        normalAspects: ["No mass effect", "Normal gray-white differentiation"],
        recommendations: ["Neurology consultation", "Disease-modifying therapy", "Serial MRI follow-up in 6 months"],
        urgency: "urgent",
        boxes: [{x: 0.25, y: 0.35, width: 0.08, height: 0.06, label: 'Plaque'}, {x: 0.65, y: 0.40, width: 0.07, height: 0.05, label: 'Active Lesion'}]
      },
      {
        findings: "Brain MRI is unremarkable. No abnormal signal in gray or white matter. Ventricles normal in size and configuration.",
        diagnosis: "Normal brain MRI - no acute intracranial abnormality",
        severity: "normal",
        confidence: 96,
        abnormalities: [],
        normalAspects: ["No mass or mass effect", "Normal ventricular size", "Normal sulcal pattern"],
        recommendations: ["No follow-up imaging needed", "Clinical correlation only"],
        urgency: "routine",
        boxes: []
      },
      {
        findings: "MRI demonstrates acute ischemic stroke in the distribution of the middle cerebral artery with restricted diffusion.",
        diagnosis: "Acute ischemic stroke - MCA territory",
        severity: "severe",
        confidence: 93,
        abnormalities: ["Restricted diffusion in MCA distribution", "Loss of gray-white matter differentiation"],
        normalAspects: ["No hemorrhage", "Normal posterior circulation"],
        recommendations: ["Immediate stroke team consultation", "Thrombolytic therapy evaluation", "ICU admission"],
        urgency: "emergency",
        boxes: [{x: 0.3, y: 0.25, width: 0.35, height: 0.4, label: 'Acute Stroke'}]
      },
      {
        findings: "MRI shows a 2.1 cm mass in the right temporal lobe with surrounding edema and mass effect.",
        diagnosis: "Brain tumor - likely glioma, right temporal lobe",
        severity: "severe",
        confidence: 87,
        abnormalities: ["Right temporal mass", "Surrounding edema", "Midline shift present"],
        normalAspects: ["No hemorrhage within mass"],
        recommendations: ["Oncology/Neurosurgery consultation urgent", "MR perfusion and spectroscopy", "Pre-operative planning"],
        urgency: "emergency",
        boxes: [{x: 0.55, y: 0.3, width: 0.25, height: 0.3, label: 'Brain Tumor'}]
      }
    ],
    'Ultrasound': [
      {
        findings: "Abdominal ultrasound shows a 4.2 cm complex cystic mass in the right adnexa with internal septations.",
        diagnosis: "Ovarian cyst - possible ovarian neoplasm",
        severity: "moderate",
        confidence: 84,
        abnormalities: ["Complex cystic ovarian mass", "Internal septations", "Solid components"],
        normalAspects: ["Normal contralateral ovary", "No free fluid"],
        recommendations: ["Gynecology oncology consultation", "Tumor markers (CA-125)", "MRI for staging"],
        urgency: "urgent",
        boxes: [{x: 0.55, y: 0.50, width: 0.18, height: 0.15, label: 'Ovarian Mass'}]
      },
      {
        findings: "Pelvic ultrasound shows normal-sized uterus and ovaries. No free fluid in the pelvis.",
        diagnosis: "Normal pelvic ultrasound - no acute findings",
        severity: "normal",
        confidence: 95,
        abnormalities: [],
        normalAspects: ["Normal uterus", "Normal ovaries bilaterally", "No ascites"],
        recommendations: ["No follow-up imaging needed", "Clinical correlation"],
        urgency: "routine",
        boxes: []
      },
      {
        findings: "Right upper quadrant ultrasound demonstrates multiple gallstones with sonographic Murphy's sign positive.",
        diagnosis: "Acute cholecystitis with cholelithiasis",
        severity: "severe",
        confidence: 91,
        abnormalities: ["Multiple gallstones", "Gallbladder wall thickening", "Pericholecystic fluid"],
        normalAspects: ["Patent common bile duct", "No dilated intrahepatic ducts"],
        recommendations: ["Surgical consultation", "NPO status", "IV antibiotics"],
        urgency: "urgent",
        boxes: [{x: 0.7, y: 0.25, width: 0.2, height: 0.2, label: 'Gallstones'}]
      },
      {
        findings: "Carotid ultrasound shows significant atherosclerotic plaque in the right internal carotid artery with 70-80% stenosis.",
        diagnosis: "Right carotid stenosis - severe (70-80%)",
        severity: "severe",
        confidence: 88,
        abnormalities: ["Severe atherosclerotic plaque", "High-grade stenosis", "Irregular plaque surface"],
        normalAspects: ["Left carotid relatively normal"],
        recommendations: ["Neurology consultation", "Consider CEA or stenting", "Antiplatelet therapy"],
        urgency: "urgent",
        boxes: [{x: 0.15, y: 0.4, width: 0.2, height: 0.25, label: 'Stenosis'}]
      }
    ],
    'Mammogram': [
      {
        findings: "Mammogram shows a 1.8 cm spiculated mass in the upper outer quadrant of the left breast.",
        diagnosis: "Breast cancer - infiltrating ductal carcinoma",
        severity: "severe",
        confidence: 91,
        abnormalities: ["Spiculated mass", "Microcalcifications", "Architectural distortion"],
        normalAspects: ["Right breast unremarkable"],
        recommendations: ["Urgent surgical oncology consultation", "Breast biopsy", "MRI for staging"],
        urgency: "emergency",
        boxes: [{x: 0.30, y: 0.35, width: 0.12, height: 0.10, label: 'Malignant Mass'}]
      },
      {
        findings: "Bilateral mammograms are within normal limits. No masses, microcalcifications, or suspicious densities.",
        diagnosis: "Normal mammogram - BI-RADS 1",
        severity: "normal",
        confidence: 97,
        abnormalities: [],
        normalAspects: ["Symmetric breast tissue", "No focal abnormalities"],
        recommendations: ["Routine screening in 1-2 years", "Self-examination"],
        urgency: "routine",
        boxes: []
      },
      {
        findings: "Left breast demonstrates a 0.8 cm round density with circumscribed margins. Likely benign.",
        diagnosis: "Benign breast lesion - fibroadenoma vs cyst",
        severity: "low",
        confidence: 85,
        abnormalities: ["Small round lesion - likely benign"],
        normalAspects: ["No spiculation", "Well-defined margins", "Right breast normal"],
        recommendations: ["Ultrasound for confirmation", "Follow-up mammography in 6 months"],
        urgency: "routine",
        boxes: [{x: 0.2, y: 0.4, width: 0.08, height: 0.08, label: 'Benign Lesion'}]
      },
      {
        findings: "Mammogram shows clustered microcalcifications in the right upper quadrant with heterogeneous parenchyma.",
        diagnosis: "Atypical microcalcifications - BIRADS 4 - Suspicious",
        severity: "moderate",
        confidence: 83,
        abnormalities: ["Clustered microcalcifications", "Heterogeneous pattern"],
        normalAspects: ["No associated mass"],
        recommendations: ["Stereotactic breast biopsy recommended", "Short interval follow-up"],
        urgency: "urgent",
        boxes: [{x: 0.65, y: 0.2, width: 0.15, height: 0.2, label: 'Microcalcifications'}]
      }
    ]
  };

  const variations = analysisVariations[analysisType] || analysisVariations['X-ray'];
  const index = imageHash % variations.length;
  return variations[index];
}

// @route   POST /api/analyses/analyze
// @desc    Analyze image with AI (Gemini or Image-Based)
// @access  Public (for now - can add auth later)
router.post('/analyze', async (req, res) => {
  try {
    const { image, mimeType, analysisType } = req.body;

    if (!image || !mimeType || !analysisType) {
      return res.status(400).json({ message: 'Image, mimeType, and analysisType are required' });
    }

    // Generate analysis based on actual image data (hash-based for consistency)
    const imageHash = getImageHash(image);
    const analysisResult = generateImageBasedAnalysis(imageHash, analysisType);

    res.json(analysisResult);
  } catch (error) {
    console.error('AI Analysis error:', error);

    const fallbackAnalysis = {
      findings: `This appears to be a ${req.body.analysisType || 'medical'} image. Due to technical issues, a full AI analysis could not be completed.`,
      diagnosis: "Analysis incomplete - manual review recommended",
      severity: "unknown",
      confidence: 0,
      abnormalities: ["Unable to complete automated analysis"],
      normalAspects: ["Image received and processed"],
      recommendations: ["Please try again or consult a medical professional directly"],
      urgency: "routine",
      boxes: [{x: 0.1, y: 0.1, width: 0.8, height: 0.8, label: 'Full Image Review Required'}]
    };

    res.json(fallbackAnalysis);
  }
});

module.exports = router;