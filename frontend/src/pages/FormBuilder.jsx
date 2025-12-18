import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formsAPI } from '../api';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Grid,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  AppBar,
  Toolbar,
  Chip,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Save as SaveIcon,
  Publish as PublishIcon,
  DragIndicator as DragIcon,
  Delete as DeleteIcon,
  Settings as SettingsIcon,
  TextFields as TextIcon,
  Email as EmailIcon,
  Numbers as NumberIcon,
  ArrowDropDown as DropdownIcon,
  CheckBox as CheckboxIcon,
  CalendarMonth as DateIcon,
  Notes as TextareaIcon,
} from '@mui/icons-material';

const FIELD_TYPES = [
  { type: 'text', label: 'Text', icon: <TextIcon /> },
  { type: 'email', label: 'Email', icon: <EmailIcon /> },
  { type: 'number', label: 'Number', icon: <NumberIcon /> },
  { type: 'dropdown', label: 'Dropdown', icon: <DropdownIcon /> },
  { type: 'checkbox', label: 'Checkbox', icon: <CheckboxIcon /> },
  { type: 'date', label: 'Date', icon: <DateIcon /> },
  { type: 'textarea', label: 'Textarea', icon: <TextareaIcon /> },
];

// Sortable field item component
const SortableFieldItem = ({ field, onEdit, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: field.key });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const fieldType = FIELD_TYPES.find(f => f.type === field.type);

  return (
    <Paper
      ref={setNodeRef}
      style={style}
      sx={{
        p: 2,
        mb: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        bgcolor: 'white',
        '&:hover': { bgcolor: 'grey.50' },
      }}
    >
      <Box {...attributes} {...listeners} sx={{ cursor: 'grab', display: 'flex' }}>
        <DragIcon color="action" />
      </Box>
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="body1" fontWeight="medium">
          {field.label || 'Untitled Field'}
          {field.required && <span style={{ color: 'red' }}> *</span>}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {fieldType?.label || field.type}
        </Typography>
      </Box>
      <IconButton size="small" onClick={() => onEdit(field)}>
        <SettingsIcon />
      </IconButton>
      <IconButton size="small" onClick={() => onDelete(field.key)} color="error">
        <DeleteIcon />
      </IconButton>
    </Paper>
  );
};

const FormBuilder = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Field editing
  const [editingField, setEditingField] = useState(null);
  const [fieldDialogOpen, setFieldDialogOpen] = useState(false);
  
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchForm();
  }, [id]);

  const fetchForm = async () => {
    try {
      setLoading(true);
      const response = await formsAPI.getOne(id);
      if (response.data.success) {
        setForm(response.data.form);
      }
    } catch (err) {
      setError('Failed to load form');
    } finally {
      setLoading(false);
    }
  };

  const generateFieldKey = () => {
    return `field_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const addField = (type) => {
    const newField = {
      key: generateFieldKey(),
      type,
      label: '',
      required: false,
      placeholder: '',
      helpText: '',
      options: type === 'dropdown' ? ['Option 1', 'Option 2'] : [],
      validation: {},
      order: form.fields.length,
      column: 1,
    };
    
    setEditingField(newField);
    setFieldDialogOpen(true);
  };

  const saveField = () => {
    if (!editingField.label.trim()) {
      return;
    }

    const existingIndex = form.fields.findIndex(f => f.key === editingField.key);
    let newFields;
    
    if (existingIndex >= 0) {
      newFields = [...form.fields];
      newFields[existingIndex] = editingField;
    } else {
      newFields = [...form.fields, editingField];
    }

    setForm({ ...form, fields: newFields });
    setFieldDialogOpen(false);
    setEditingField(null);
  };

  const deleteField = (key) => {
    setForm({
      ...form,
      fields: form.fields.filter(f => f.key !== key),
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    
    if (active.id !== over?.id) {
      const oldIndex = form.fields.findIndex(f => f.key === active.id);
      const newIndex = form.fields.findIndex(f => f.key === over?.id);
      
      const newFields = arrayMove(form.fields, oldIndex, newIndex).map((f, i) => ({
        ...f,
        order: i,
      }));
      
      setForm({ ...form, fields: newFields });
    }
  };

  const saveForm = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await formsAPI.update(id, {
        title: form.title,
        description: form.description,
        fields: form.fields,
      });
      
      if (response.data.success) {
        setSuccess('Form saved successfully!');
        setForm(response.data.form);
      }
    } catch (err) {
      setError('Failed to save form');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async () => {
    try {
      await saveForm();
      const response = await formsAPI.togglePublish(id);
      if (response.data.success) {
        setForm(response.data.form);
        setSuccess(response.data.message);
      }
    } catch (err) {
      setError('Failed to update form');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!form) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">Form not found</Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.100' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <IconButton color="inherit" onClick={() => navigate('/dashboard')} sx={{ mr: 2 }}>
            <BackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {form.title}
          </Typography>
          <Chip
            label={form.isPublished ? 'Published' : 'Draft'}
            color={form.isPublished ? 'success' : 'default'}
            sx={{ mr: 2 }}
          />
          <Button
            color="inherit"
            startIcon={<SaveIcon />}
            onClick={saveForm}
            disabled={saving}
            sx={{ mr: 1 }}
          >
            {saving ? 'Saving...' : 'Save'}
          </Button>
          <Button
            variant="contained"
            color={form.isPublished ? 'warning' : 'success'}
            startIcon={<PublishIcon />}
            onClick={togglePublish}
          >
            {form.isPublished ? 'Unpublish' : 'Publish'}
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

        <Grid container spacing={3}>
          {/* Left Panel - Field Types */}
          <Grid item xs={12} md={3}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Add Fields
                </Typography>
                <Divider sx={{ mb: 2 }} />
                {FIELD_TYPES.map((fieldType) => (
                  <Button
                    key={fieldType.type}
                    fullWidth
                    variant="outlined"
                    startIcon={fieldType.icon}
                    onClick={() => addField(fieldType.type)}
                    sx={{ mb: 1, justifyContent: 'flex-start' }}
                  >
                    {fieldType.label}
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Form Settings */}
            <Card sx={{ mt: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Form Settings
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <TextField
                  fullWidth
                  label="Form Title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  margin="normal"
                  size="small"
                />
                <TextField
                  fullWidth
                  label="Description"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  margin="normal"
                  size="small"
                  multiline
                  rows={2}
                />
                {form.isPublished && (
                  <Box sx={{ mt: 2, p: 1.5, bgcolor: 'success.light', borderRadius: 1 }}>
                    <Typography variant="caption" color="success.dark">
                      Public URL:
                    </Typography>
                    <Typography variant="body2" fontFamily="monospace">
                      /forms/{form.slug}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Middle Panel - Form Fields */}
          <Grid item xs={12} md={5}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Form Fields ({form.fields.length})
                </Typography>
                <Divider sx={{ mb: 2 }} />
                
                {form.fields.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                    <Typography>No fields yet</Typography>
                    <Typography variant="caption">Click a field type to add</Typography>
                  </Box>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={form.fields.map(f => f.key)}
                      strategy={verticalListSortingStrategy}
                    >
                      {form.fields
                        .sort((a, b) => a.order - b.order)
                        .map((field) => (
                          <SortableFieldItem
                            key={field.key}
                            field={field}
                            onEdit={(f) => {
                              setEditingField({ ...f });
                              setFieldDialogOpen(true);
                            }}
                            onDelete={deleteField}
                          />
                        ))}
                    </SortableContext>
                  </DndContext>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Right Panel - Preview */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Preview
                </Typography>
                <Divider sx={{ mb: 2 }} />
                
                <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="h5" gutterBottom>
                    {form.title}
                  </Typography>
                  {form.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                      {form.description}
                    </Typography>
                  )}
                  
                  {form.fields
                    .sort((a, b) => a.order - b.order)
                    .map((field) => (
                      <Box key={field.key} sx={{ mb: 2 }}>
                        <Typography variant="body2" fontWeight="medium" sx={{ mb: 0.5 }}>
                          {field.label || 'Untitled'}
                          {field.required && <span style={{ color: 'red' }}> *</span>}
                        </Typography>
                        
                        {field.type === 'text' && (
                          <TextField fullWidth size="small" placeholder={field.placeholder} disabled />
                        )}
                        {field.type === 'email' && (
                          <TextField fullWidth size="small" type="email" placeholder={field.placeholder} disabled />
                        )}
                        {field.type === 'number' && (
                          <TextField fullWidth size="small" type="number" placeholder={field.placeholder} disabled />
                        )}
                        {field.type === 'dropdown' && (
                          <TextField fullWidth size="small" select disabled value="">
                            <MenuItem value="">Select...</MenuItem>
                            {field.options?.map((opt, i) => (
                              <MenuItem key={i} value={opt}>{opt}</MenuItem>
                            ))}
                          </TextField>
                        )}
                        {field.type === 'checkbox' && (
                          <FormControlLabel control={<Checkbox disabled />} label={field.placeholder || 'Check this'} />
                        )}
                        {field.type === 'date' && (
                          <TextField fullWidth size="small" type="date" disabled />
                        )}
                        {field.type === 'textarea' && (
                          <TextField fullWidth size="small" multiline rows={3} placeholder={field.placeholder} disabled />
                        )}
                        
                        {field.helpText && (
                          <Typography variant="caption" color="text.secondary">
                            {field.helpText}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  
                  <Button variant="contained" fullWidth disabled sx={{ mt: 2 }}>
                    Submit
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>

      {/* Field Edit Dialog */}
      <Dialog open={fieldDialogOpen} onClose={() => setFieldDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingField && form.fields.find(f => f.key === editingField.key) ? 'Edit Field' : 'Add Field'}
        </DialogTitle>
        <DialogContent>
          {editingField && (
            <>
              <TextField
                fullWidth
                label="Label"
                value={editingField.label}
                onChange={(e) => setEditingField({ ...editingField, label: e.target.value })}
                margin="normal"
                autoFocus
                required
              />
              <TextField
                fullWidth
                label="Placeholder"
                value={editingField.placeholder || ''}
                onChange={(e) => setEditingField({ ...editingField, placeholder: e.target.value })}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Help Text"
                value={editingField.helpText || ''}
                onChange={(e) => setEditingField({ ...editingField, helpText: e.target.value })}
                margin="normal"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={editingField.required}
                    onChange={(e) => setEditingField({ ...editingField, required: e.target.checked })}
                  />
                }
                label="Required"
                sx={{ mt: 1 }}
              />
              
              {editingField.type === 'dropdown' && (
                <TextField
                  fullWidth
                  label="Options (comma separated)"
                  value={editingField.options?.join(', ') || ''}
                  onChange={(e) => setEditingField({
                    ...editingField,
                    options: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                  })}
                  margin="normal"
                  helperText="Enter options separated by commas"
                />
              )}
              
              {(editingField.type === 'text' || editingField.type === 'textarea') && (
                <Grid container spacing={2} sx={{ mt: 0 }}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Min Length"
                      type="number"
                      value={editingField.validation?.minLength || ''}
                      onChange={(e) => setEditingField({
                        ...editingField,
                        validation: { ...editingField.validation, minLength: parseInt(e.target.value) || undefined },
                      })}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Max Length"
                      type="number"
                      value={editingField.validation?.maxLength || ''}
                      onChange={(e) => setEditingField({
                        ...editingField,
                        validation: { ...editingField.validation, maxLength: parseInt(e.target.value) || undefined },
                      })}
                      size="small"
                    />
                  </Grid>
                </Grid>
              )}
              
              {editingField.type === 'number' && (
                <Grid container spacing={2} sx={{ mt: 0 }}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Min Value"
                      type="number"
                      value={editingField.validation?.min ?? ''}
                      onChange={(e) => setEditingField({
                        ...editingField,
                        validation: { ...editingField.validation, min: parseFloat(e.target.value) || undefined },
                      })}
                      size="small"
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Max Value"
                      type="number"
                      value={editingField.validation?.max ?? ''}
                      onChange={(e) => setEditingField({
                        ...editingField,
                        validation: { ...editingField.validation, max: parseFloat(e.target.value) || undefined },
                      })}
                      size="small"
                    />
                  </Grid>
                </Grid>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFieldDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={saveField}
            variant="contained"
            disabled={!editingField?.label?.trim()}
          >
            Save Field
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FormBuilder;
