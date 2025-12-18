const mongoose = require('mongoose');

const fieldSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['text', 'email', 'number', 'dropdown', 'checkbox', 'date', 'textarea']
  },
  label: {
    type: String,
    required: true
  },
  required: {
    type: Boolean,
    default: false
  },
  placeholder: {
    type: String,
    default: ''
  },
  helpText: {
    type: String,
    default: ''
  },
  options: [{
    type: String
  }],
  validation: {
    minLength: Number,
    maxLength: Number,
    min: Number,
    max: Number
  },
  order: {
    type: Number,
    default: 0
  },
  column: {
    type: Number,
    default: 1,
    enum: [1, 2]
  }
}, { _id: true });

const formSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  fields: [fieldSchema],
  isPublished: {
    type: Boolean,
    default: false
  },
  version: {
    type: Number,
    default: 1
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt field before saving
formSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Form', formSchema);
