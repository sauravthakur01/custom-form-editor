const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Form = require('../models/Form');
const Submission = require('../models/Submission');
const User = require('../models/User');

// Generate unique ID (replacement for nanoid)
const generateId = (length = 6) => {
  return crypto.randomBytes(length).toString('hex').slice(0, length);
};

// Middleware to get user from email header
const getUserFromEmail = async (req, res, next) => {
  const email = req.headers['x-user-email'];
  
  if (!email) {
    return res.status(401).json({ 
      success: false, 
      message: 'Authentication required' 
    });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  
  if (!user) {
    return res.status(401).json({ 
      success: false, 
      message: 'User not found' 
    });
  }

  req.user = user;
  next();
};

// Apply middleware to all routes
router.use(getUserFromEmail);

// GET /api/forms - Get all forms for user
router.get('/', async (req, res) => {
  try {
    const forms = await Form.find({ userId: req.user._id })
      .sort({ updatedAt: -1 });

    // Get submission counts for each form
    const formsWithCounts = await Promise.all(
      forms.map(async (form) => {
        const count = await Submission.countDocuments({ formId: form._id });
        return {
          ...form.toObject(),
          submissionCount: count
        };
      })
    );

    res.json({ success: true, forms: formsWithCounts });
  } catch (error) {
    console.error('Get forms error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/forms - Create new form
router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title is required' 
      });
    }

    // Generate unique slug
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    const slug = `${baseSlug}-${generateId(6)}`;

    const form = new Form({
      userId: req.user._id,
      title: title.trim(),
      description: description || '',
      slug,
      fields: [],
      isPublished: false
    });

    await form.save();

    res.status(201).json({ success: true, form });
  } catch (error) {
    console.error('Create form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/forms/:id - Get single form
router.get('/:id', async (req, res) => {
  try {
    const form = await Form.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    res.json({ success: true, form });
  } catch (error) {
    console.error('Get form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// PUT /api/forms/:id - Update form
router.put('/:id', async (req, res) => {
  try {
    const { title, description, fields } = req.body;

    const form = await Form.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    if (title) form.title = title.trim();
    if (description !== undefined) form.description = description;
    if (fields) {
      // Assign keys to fields that don't have one
      form.fields = fields.map((field, index) => ({
        ...field,
        key: field.key || `field_${generateId(8)}`,
        order: field.order !== undefined ? field.order : index
      }));
    }

    await form.save();

    res.json({ success: true, form });
  } catch (error) {
    console.error('Update form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// DELETE /api/forms/:id - Delete form
router.delete('/:id', async (req, res) => {
  try {
    const form = await Form.findOneAndDelete({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    // Also delete all submissions
    await Submission.deleteMany({ formId: form._id });

    res.json({ success: true, message: 'Form deleted' });
  } catch (error) {
    console.error('Delete form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/forms/:id/publish - Toggle publish status
router.post('/:id/publish', async (req, res) => {
  try {
    const form = await Form.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    form.isPublished = !form.isPublished;
    
    // Increment version when publishing with changes
    if (form.isPublished && form.isModified()) {
      form.version += 1;
    }

    await form.save();

    res.json({ 
      success: true, 
      form,
      message: form.isPublished ? 'Form published' : 'Form unpublished'
    });
  } catch (error) {
    console.error('Publish form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/forms/:id/submissions - Get submissions with filters
router.get('/:id/submissions', async (req, res) => {
  try {
    const { search, startDate, endDate, field, value } = req.query;

    const form = await Form.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    // Build query
    let query = { formId: form._id };

    // Date range filter
    if (startDate || endDate) {
      query.submittedAt = {};
      if (startDate) query.submittedAt.$gte = new Date(startDate);
      if (endDate) query.submittedAt.$lte = new Date(endDate);
    }

    let submissions = await Submission.find(query)
      .sort({ submittedAt: -1 });

    // Convert Map to regular object for easier handling
    submissions = submissions.map(sub => ({
      ...sub.toObject(),
      data: Object.fromEntries(sub.data)
    }));

    // Search filter (search across all fields)
    if (search) {
      const searchLower = search.toLowerCase();
      submissions = submissions.filter(sub => {
        return Object.values(sub.data).some(val => 
          String(val).toLowerCase().includes(searchLower)
        );
      });
    }

    // Field value filter
    if (field && value !== undefined) {
      submissions = submissions.filter(sub => 
        String(sub.data[field]).toLowerCase() === String(value).toLowerCase()
      );
    }

    res.json({ 
      success: true, 
      submissions,
      form: {
        title: form.title,
        fields: form.fields
      },
      total: submissions.length
    });
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET /api/forms/:id/export - Export submissions as CSV
router.get('/:id/export', async (req, res) => {
  try {
    const { Parser } = require('json2csv');

    const form = await Form.findOne({ 
      _id: req.params.id, 
      userId: req.user._id 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }

    const submissions = await Submission.find({ formId: form._id })
      .sort({ submittedAt: -1 });

    if (submissions.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No submissions to export' 
      });
    }

    // Build CSV data
    const csvData = submissions.map(sub => {
      const row = {
        submitted_at: sub.submittedAt.toISOString()
      };
      
      form.fields.forEach(field => {
        row[field.label] = sub.data.get(field.key) || '';
      });
      
      return row;
    });

    // Create CSV
    const fields = ['submitted_at', ...form.fields.map(f => f.label)];
    const parser = new Parser({ fields });
    const csv = parser.parse(csvData);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${form.slug}-submissions.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
