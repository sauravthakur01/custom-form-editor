const express = require('express');
const router = express.Router();
const Form = require('../models/Form');
const Submission = require('../models/Submission');

// GET /api/public/forms/:slug - Get public form by slug
router.get('/forms/:slug', async (req, res) => {
  try {
    const form = await Form.findOne({ 
      slug: req.params.slug,
      isPublished: true 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found or not published' 
      });
    }

    // Return only necessary fields for public view
    res.json({ 
      success: true, 
      form: {
        id: form._id,
        title: form.title,
        description: form.description,
        fields: form.fields.map(f => ({
          key: f.key,
          type: f.type,
          label: f.label,
          required: f.required,
          placeholder: f.placeholder,
          helpText: f.helpText,
          options: f.options,
          validation: f.validation,
          order: f.order,
          column: f.column
        })).sort((a, b) => a.order - b.order),
        version: form.version
      }
    });
  } catch (error) {
    console.error('Get public form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// POST /api/public/forms/:slug/submit - Submit form response
router.post('/forms/:slug/submit', async (req, res) => {
  try {
    const { data } = req.body;

    const form = await Form.findOne({ 
      slug: req.params.slug,
      isPublished: true 
    });

    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found or not published' 
      });
    }

    // Validate required fields
    const errors = [];
    for (const field of form.fields) {
      const value = data[field.key];
      
      // Check required
      if (field.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field.label} is required`);
        continue;
      }

      // Skip validation if field is empty and not required
      if (value === undefined || value === null || value === '') {
        continue;
      }

      // Type-specific validation
      switch (field.type) {
        case 'email':
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            errors.push(`${field.label} must be a valid email`);
          }
          break;
        
        case 'number':
          if (isNaN(value)) {
            errors.push(`${field.label} must be a number`);
          } else {
            if (field.validation?.min !== undefined && value < field.validation.min) {
              errors.push(`${field.label} must be at least ${field.validation.min}`);
            }
            if (field.validation?.max !== undefined && value > field.validation.max) {
              errors.push(`${field.label} must be at most ${field.validation.max}`);
            }
          }
          break;
        
        case 'text':
        case 'textarea':
          if (field.validation?.minLength && value.length < field.validation.minLength) {
            errors.push(`${field.label} must be at least ${field.validation.minLength} characters`);
          }
          if (field.validation?.maxLength && value.length > field.validation.maxLength) {
            errors.push(`${field.label} must be at most ${field.validation.maxLength} characters`);
          }
          break;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed',
        errors 
      });
    }

    // Create submission
    const submission = new Submission({
      formId: form._id,
      formVersion: form.version,
      data: new Map(Object.entries(data))
    });

    await submission.save();

    res.status(201).json({ 
      success: true, 
      message: 'Form submitted successfully',
      submissionId: submission._id
    });
  } catch (error) {
    console.error('Submit form error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
