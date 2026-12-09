import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { 
  Loader2, MapPin, Clock, DollarSign, Calendar, 
  ArrowLeft, Send, CheckCircle, Building2, Users 
} from 'lucide-react';
import { toast } from 'sonner';

const InternshipDetailPage = () => {
  const { internshipId } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [hasApplied, setHasApplied] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const isStudent = user?.user_type === 'student';
  const isOwner = internship?.business_id === user?.user_id;

  useEffect(() => {
    const fetchInternship = async () => {
      try {
        const response = await api.get(`/internships/${internshipId}`);
        setInternship(response.data);

        // Check if already applied
        if (isStudent) {
          const appsRes = await api.get('/applications/student');
          setHasApplied(appsRes.data.some(app => app.internship_id === internshipId));
        }
      } catch (error) {
        toast.error('Failed to load internship');
        navigate('/internships');
      } finally {
        setLoading(false);
      }
    };
    fetchInternship();
  }, [internshipId]);

  const handleApply = async () => {
    setApplying(true);
    try {
      await api.post('/applications', {
        internship_id: internshipId,
        cover_letter: coverLetter
      });
      setHasApplied(true);
      setDialogOpen(false);
      toast.success('Application submitted successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!internship) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Internship not found</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto" data-testid="internship-detail-page">
        {/* Back Button */}
        <button
          onClick={() => navigate('/internships')}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          data-testid="back-btn"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to internships
        </button>

        {/* Header Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex gap-4">
              <Avatar className="w-16 h-16">
                <AvatarImage src={internship.business_photo} />
                <AvatarFallback className="bg-primary/10 text-primary text-xl">
                  {internship.business_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h1 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {internship.title}
                </h1>
                <button 
                  className="text-primary hover:underline font-medium"
                  onClick={() => navigate(`/profile/${internship.business_id}`)}
                >
                  {internship.business_name}
                </button>
                
                <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    <span>{internship.location}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{internship.duration}</span>
                  </div>
                  {internship.stipend && (
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4" />
                      <span>{internship.stipend}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{internship.applications_count} applicants</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex gap-3">
              {isStudent && !isOwner && (
                hasApplied ? (
                  <Button disabled className="rounded-full" data-testid="applied-btn">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Applied
                  </Button>
                ) : (
                  <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="rounded-full btn-hover-lift" data-testid="apply-btn">
                        <Send className="w-4 h-4 mr-2" />
                        Apply Now
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Apply for {internship.title}</DialogTitle>
                        <DialogDescription>
                          Write a brief cover letter explaining why you're a great fit for this position.
                        </DialogDescription>
                      </DialogHeader>
                      <Textarea
                        placeholder="Tell us why you're interested in this internship and what makes you a good candidate..."
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        rows={5}
                        data-testid="cover-letter-input"
                      />
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleApply} 
                          disabled={applying}
                          data-testid="submit-application-btn"
                        >
                          {applying ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Submitting...
                            </>
                          ) : (
                            'Submit Application'
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )
              )}
              
              {isOwner && (
                <Button 
                  onClick={() => navigate(`/internships/${internshipId}/applications`)}
                  className="rounded-full"
                  data-testid="view-applications-btn"
                >
                  <Users className="w-4 h-4 mr-2" />
                  View Applications ({internship.applications_count})
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Description */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap">{internship.description}</p>
          </CardContent>
        </Card>

        {/* Requirements */}
        {internship.requirements?.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc list-inside space-y-2">
                {internship.requirements.map((req, i) => (
                  <li key={i} className="text-foreground">{req}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {/* Skills */}
        {internship.skills_required?.length > 0 && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Skills Required</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {internship.skills_required.map((skill, i) => (
                  <Badge key={i} variant="secondary" className="skill-tag">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Deadline */}
        <Card>
          <CardContent className="py-4 flex items-center gap-3">
            <Calendar className="w-5 h-5 text-muted-foreground" />
            <div>
              <p className="text-sm text-muted-foreground">Application Deadline</p>
              <p className="font-semibold">
                {new Date(internship.deadline).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default InternshipDetailPage;
