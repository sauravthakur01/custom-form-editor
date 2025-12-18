import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { publicAPI } from '../api';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  FormControlLabel,
  Checkbox,
  MenuItem,
  Alert,
  CircularProgress,
} from '@mui/material';
import { CheckCircle as SuccessIcon } from '@mui/icons-material';

const PublicForm = () => {
  const { slug } = useParams();
  const [form, setForm] = useState(null);
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState([]);

  useEffect(() => {
    fetchForm();
  }, [slug]);

  const fetchForm = async () => {
    try {
      setLoading(true);
      const response = await publicAPI.getForm(slug);
      if (response.data.success) {
        setForm(response.data.form);
        // Initialize form data with empty values
        const initialData = {};
        response.data.form.fields.forEach(field => {
          initialData[field.key] = field.type === 'checkbox' ? false : '';
        });
        setFormData(initialData);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Form not found');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    setValidationErrors([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setValidationErrors([]);

    try {
      const response = await publicAPI.submitForm(slug, formData);
      if (response.data.success) {
        setSubmitted(true);
      }
    } catch (err) {
      if (err.response?.data?.errors) {
        setValidationErrors(err.response.data.errors);
      } else {
        setError(err.response?.data?.message || 'Failed to submit form');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error && !form) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  if (submitted) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <Card sx={{ maxWidth: 500, textAlign: 'center' }}>
          <CardContent sx={{ p: 6 }}>
            <SuccessIcon sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Thank You!
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Your response has been submitted successfully.
            </Typography>
          </CardContent>
        </Card>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        py: 4,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}
    >
      <Container maxWidth="sm">
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              {form.title}
            </Typography>
            
            {form.description && (
              <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
                {form.description}
              </Typography>
            )}

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {validationErrors.length > 0 && (
              <Alert severity="error" sx={{ mb: 3 }}>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              {form.fields
                .sort((a, b) => a.order - b.order)
                .map((field) => (
                  <Box key={field.key} sx={{ mb: 3 }}>
                    {field.type !== 'checkbox' && (
                      <Typography variant="body2" fontWeight="medium" sx={{ mb: 0.5 }}>
                        {field.label}
                        {field.required && <span style={{ color: 'red' }}> *</span>}
                      </Typography>
                    )}

                    {field.type === 'text' && (
                      <TextField
                        fullWidth
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        inputProps={{
                          minLength: field.validation?.minLength,
                          maxLength: field.validation?.maxLength,
                        }}
                      />
                    )}

                    {field.type === 'email' && (
                      <TextField
                        fullWidth
                        type="email"
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                      />
                    )}

                    {field.type === 'number' && (
                      <TextField
                        fullWidth
                        type="number"
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, parseFloat(e.target.value))}
                        placeholder={field.placeholder}
                        required={field.required}
                        inputProps={{
                          min: field.validation?.min,
                          max: field.validation?.max,
                        }}
                      />
                    )}

                    {field.type === 'dropdown' && (
                      <TextField
                        fullWidth
                        select
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        required={field.required}
                      >
                        <MenuItem value="">Select...</MenuItem>
                        {field.options?.map((opt, i) => (
                          <MenuItem key={i} value={opt}>{opt}</MenuItem>
                        ))}
                      </TextField>
                    )}

                    {field.type === 'checkbox' && (
                      <FormControlLabel
                        control={
                          <Checkbox
                            checked={formData[field.key] || false}
                            onChange={(e) => handleChange(field.key, e.target.checked)}
                            required={field.required}
                          />
                        }
                        label={
                          <>
                            {field.label}
                            {field.required && <span style={{ color: 'red' }}> *</span>}
                          </>
                        }
                      />
                    )}

                    {field.type === 'date' && (
                      <TextField
                        fullWidth
                        type="date"
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        required={field.required}
                        InputLabelProps={{ shrink: true }}
                      />
                    )}

                    {field.type === 'textarea' && (
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        value={formData[field.key] || ''}
                        onChange={(e) => handleChange(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        inputProps={{
                          minLength: field.validation?.minLength,
                          maxLength: field.validation?.maxLength,
                        }}
                      />
                    )}

                    {field.helpText && (
                      <Typography variant="caption" color="text.secondary">
                        {field.helpText}
                      </Typography>
                    )}
                  </Box>
                ))}

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={submitting}
                sx={{ mt: 2, py: 1.5 }}
              >
                {submitting ? <CircularProgress size={24} /> : 'Submit'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Typography
          variant="caption"
          sx={{ display: 'block', textAlign: 'center', mt: 3, color: 'white', opacity: 0.8 }}
        >
          Powered by FormBuilder
        </Typography>
      </Container>
    </Box>
  );
};

export default PublicForm;
