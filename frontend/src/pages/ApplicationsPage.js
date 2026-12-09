import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { 
  Loader2, ArrowLeft, Check, X, Mail, 
  FileText, Calendar, ChevronDown, ChevronUp 
} from 'lucide-react';
import { toast } from 'sonner';

const ApplicationsPage = () => {
  const { internshipId } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [applications, setApplications] = useState([]);
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedApp, setExpandedApp] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appsRes, internRes] = await Promise.all([
          api.get(`/applications/business/${internshipId}`),
          api.get(`/internships/${internshipId}`)
        ]);
        setApplications(appsRes.data);
        setInternship(internRes.data);
      } catch (error) {
        toast.error('Failed to load applications');
        navigate('/internships');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [internshipId]);

  const handleUpdateStatus = async (applicationId, status) => {
    try {
      await api.put(`/applications/${applicationId}/status`, { status });
      setApplications(prev => 
        prev.map(app => 
          app.application_id === applicationId ? { ...app, status } : app
        )
      );
      toast.success(`Application ${status}`);
    } catch (error) {
      toast.error('Failed to update application');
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

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto" data-testid="applications-page">
        <button
          onClick={() => navigate(`/internships/${internshipId}`)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to internship
        </button>

        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Applications for {internship?.title}
          </h1>
          <p className="text-muted-foreground">
            {applications.length} total applications
          </p>
        </div>

        {applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No applications yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <Card key={app.application_id} className="overflow-hidden">
                <CardContent className="p-0">
                  <div 
                    className="p-4 flex items-center gap-4 cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => setExpandedApp(expandedApp === app.application_id ? null : app.application_id)}
                  >
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={app.student_photo} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {app.student_name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{app.student_name}</h3>
                        <Badge variant={
                          app.status === 'accepted' ? 'default' :
                          app.status === 'declined' ? 'destructive' : 'secondary'
                        }>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {app.student_email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(app.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {expandedApp === app.application_id ? (
                      <ChevronUp className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>

                  {expandedApp === app.application_id && (
                    <div className="border-t px-4 py-4 bg-muted/30">
                      {app.cover_letter && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            Cover Letter
                          </h4>
                          <p className="text-sm text-foreground whitespace-pre-wrap bg-background p-3 rounded-lg border">
                            {app.cover_letter}
                          </p>
                        </div>
                      )}

                      <div className="flex gap-2 justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/profile/${app.student_id}`);
                          }}
                        >
                          View Profile
                        </Button>
                        
                        {app.status === 'pending' && (
                          <>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateStatus(app.application_id, 'declined');
                              }}
                              data-testid={`decline-btn-${app.application_id}`}
                            >
                              <X className="w-4 h-4 mr-1" />
                              Decline
                            </Button>
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateStatus(app.application_id, 'accepted');
                              }}
                              data-testid={`accept-btn-${app.application_id}`}
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Accept
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ApplicationsPage;
