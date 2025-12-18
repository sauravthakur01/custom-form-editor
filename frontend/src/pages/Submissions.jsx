import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formsAPI } from '../api';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  CircularProgress,
  Alert,
  AppBar,
  Toolbar,
  Chip,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  Download as DownloadIcon,
  Visibility as ViewIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
} from '@mui/icons-material';

const Submissions = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  
  // Filters
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Detail view
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    fetchSubmissions();
  }, [id]);

  const fetchSubmissions = async (filters = {}) => {
    try {
      setLoading(true);
      const params = {
        ...(search && { search }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        ...filters,
      };
      
      const response = await formsAPI.getSubmissions(id, params);
      if (response.data.success) {
        setSubmissions(response.data.submissions);
        setForm(response.data.form);
        setTotal(response.data.total);
      }
    } catch (err) {
      setError('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchSubmissions();
  };

  const clearFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    fetchSubmissions({ search: '', startDate: '', endDate: '' });
  };

  const exportCSV = async () => {
    try {
      const response = await formsAPI.exportCSV(id);
      
      // Create download link
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `submissions-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export CSV');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const viewDetail = (submission) => {
    setSelectedSubmission(submission);
    setDetailOpen(true);
  };

  if (loading && !form) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  // Get visible columns (first 4 fields)
  const visibleFields = form?.fields?.slice(0, 4) || [];

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.100' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <IconButton color="inherit" onClick={() => navigate('/dashboard')} sx={{ mr: 2 }}>
            <BackIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {form?.title} - Submissions
          </Typography>
          <Chip label={`${total} responses`} sx={{ mr: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }} />
          <Button
            color="inherit"
            startIcon={<DownloadIcon />}
            onClick={exportCSV}
            disabled={submissions.length === 0}
          >
            Export CSV
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <form onSubmit={handleSearch}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Search submissions..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    InputProps={{
                      startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} />,
                    }}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="From"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="To"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<FilterIcon />}
                    fullWidth
                  >
                    Apply
                  </Button>
                </Grid>
                <Grid item xs={6} md={2}>
                  <Button variant="outlined" onClick={clearFilters} fullWidth>
                    Clear
                  </Button>
                </Grid>
              </Grid>
            </form>
          </CardContent>
        </Card>

        {/* Submissions Table */}
        <Card>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.100' }}>
                  <TableCell sx={{ fontWeight: 'bold' }}>Submitted At</TableCell>
                  {visibleFields.map((field) => (
                    <TableCell key={field.key} sx={{ fontWeight: 'bold' }}>
                      {field.label}
                    </TableCell>
                  ))}
                  <TableCell sx={{ fontWeight: 'bold' }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={visibleFields.length + 2} align="center" sx={{ py: 4 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : submissions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={visibleFields.length + 2} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">No submissions found</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  submissions.map((submission) => (
                    <TableRow key={submission._id} hover>
                      <TableCell>
                        <Typography variant="body2">
                          {formatDate(submission.submittedAt)}
                        </Typography>
                      </TableCell>
                      {visibleFields.map((field) => (
                        <TableCell key={field.key}>
                          <Typography variant="body2" noWrap sx={{ maxWidth: 200 }}>
                            {submission.data[field.key]?.toString() || '-'}
                          </Typography>
                        </TableCell>
                      ))}
                      <TableCell align="right">
                        <IconButton onClick={() => viewDetail(submission)} size="small">
                          <ViewIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Container>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Submission Details</DialogTitle>
        <DialogContent>
          {selectedSubmission && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                Submitted: {formatDate(selectedSubmission.submittedAt)}
              </Typography>
              
              <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                {form?.fields?.map((field) => (
                  <Box key={field.key} sx={{ mb: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                      {field.label}
                    </Typography>
                    <Typography variant="body1">
                      {selectedSubmission.data[field.key]?.toString() || '-'}
                    </Typography>
                  </Box>
                ))}
              </Box>

              <Typography variant="subtitle2" sx={{ mt: 3, mb: 1 }}>
                Raw JSON
              </Typography>
              <Paper sx={{ p: 2, bgcolor: 'grey.900', overflow: 'auto' }}>
                <pre style={{ margin: 0, color: '#fff', fontSize: '12px' }}>
                  {JSON.stringify(selectedSubmission.data, null, 2)}
                </pre>
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Submissions;
