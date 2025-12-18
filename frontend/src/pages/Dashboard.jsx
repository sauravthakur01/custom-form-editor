import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formsAPI } from '../api';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  CardActions,
  Grid,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert,
  Tooltip,
  AppBar,
  Toolbar,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  ContentCopy as CopyIcon,
  Publish as PublishIcon,
} from '@mui/icons-material';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newFormTitle, setNewFormTitle] = useState('');
  const [newFormDescription, setNewFormDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState('');

  const fetchForms = async () => {
    try {
      setLoading(true);
      const response = await formsAPI.getAll();
      if (response.data.success) {
        setForms(response.data.forms);
      }
    } catch (err) {
      setError('Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handleCreateForm = async () => {
    if (!newFormTitle.trim()) return;

    setCreating(true);
    try {
      const response = await formsAPI.create({
        title: newFormTitle,
        description: newFormDescription,
      });
      if (response.data.success) {
        setCreateDialogOpen(false);
        setNewFormTitle('');
        setNewFormDescription('');
        navigate(`/builder/${response.data.form._id}`);
      }
    } catch (err) {
      setError('Failed to create form');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteForm = async (id) => {
    if (!window.confirm('Are you sure you want to delete this form?')) return;

    try {
      await formsAPI.delete(id);
      fetchForms();
    } catch (err) {
      setError('Failed to delete form');
    }
  };

  const handleTogglePublish = async (id) => {
    try {
      await formsAPI.togglePublish(id);
      fetchForms();
    } catch (err) {
      setError('Failed to update form');
    }
  };

  const copyLink = (slug) => {
    const url = `${window.location.origin}/forms/${slug}`;
    navigator.clipboard.writeText(url);
    setCopied(slug);
    setTimeout(() => setCopied(''), 2000);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.100' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            📝 FormBuilder
          </Typography>
          <Typography variant="body2" sx={{ mr: 2 }}>
            {user?.email}
          </Typography>
          <Button color="inherit" onClick={logout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          <Typography variant="h4" fontWeight="bold">
            My Forms
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            size="large"
          >
            Create New Form
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : forms.length === 0 ? (
          <Card sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No forms yet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Create your first form to get started
            </Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateDialogOpen(true)}>
              Create Form
            </Button>
          </Card>
        ) : (
          <Grid container spacing={3}>
            {forms.map((form) => (
              <Grid item xs={12} md={6} lg={4} key={form._id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="h6" fontWeight="bold" noWrap>
                        {form.title}
                      </Typography>
                      <Chip
                        label={form.isPublished ? 'Published' : 'Draft'}
                        color={form.isPublished ? 'success' : 'default'}
                        size="small"
                      />
                    </Box>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {form.description || 'No description'}
                    </Typography>

                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Typography variant="caption" color="text.secondary">
                        📊 {form.submissionCount || 0} responses
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        📋 {form.fields?.length || 0} fields
                      </Typography>
                    </Box>

                    {form.isPublished && (
                      <Box sx={{ mt: 2, p: 1, bgcolor: 'grey.100', borderRadius: 1, display: 'flex', alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ flexGrow: 1, fontFamily: 'monospace' }} noWrap>
                          /forms/{form.slug}
                        </Typography>
                        <Tooltip title={copied === form.slug ? 'Copied!' : 'Copy link'}>
                          <IconButton size="small" onClick={() => copyLink(form.slug)}>
                            <CopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    )}
                  </CardContent>

                  <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                    <Box>
                      <Tooltip title="Edit">
                        <IconButton onClick={() => navigate(`/builder/${form._id}`)}>
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      {form.isPublished && (
                        <Tooltip title="View Submissions">
                          <IconButton onClick={() => navigate(`/submissions/${form._id}`)}>
                            <ViewIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    <Box>
                      <Tooltip title={form.isPublished ? 'Unpublish' : 'Publish'}>
                        <IconButton 
                          onClick={() => handleTogglePublish(form._id)}
                          color={form.isPublished ? 'success' : 'default'}
                        >
                          <PublishIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton onClick={() => handleDeleteForm(form._id)} color="error">
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>

      {/* Create Form Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Form</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Form Title"
            value={newFormTitle}
            onChange={(e) => setNewFormTitle(e.target.value)}
            margin="normal"
            autoFocus
            required
          />
          <TextField
            fullWidth
            label="Description (optional)"
            value={newFormDescription}
            onChange={(e) => setNewFormDescription(e.target.value)}
            margin="normal"
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleCreateForm}
            variant="contained"
            disabled={!newFormTitle.trim() || creating}
          >
            {creating ? <CircularProgress size={20} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Dashboard;
