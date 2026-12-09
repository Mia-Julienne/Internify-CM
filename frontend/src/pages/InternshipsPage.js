import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { 
  Loader2, MapPin, Clock, DollarSign, Calendar, 
  Plus, Briefcase, Search, Filter, ArrowRight, Sparkles 
} from 'lucide-react';
import { toast } from 'sonner';

const InternshipsPage = () => {
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const isBusiness = user?.user_type === 'business';

  useEffect(() => {
    const fetchInternships = async () => {
      try {
        const response = await api.get('/internships');
        setInternships(response.data);
      } catch (error) {
        toast.error('Failed to load internships');
      } finally {
        setLoading(false);
      }
    };
    fetchInternships();
  }, []);

  const filteredInternships = internships.filter(intern =>
    intern.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    intern.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
    intern.skills_required.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto" data-testid="internships-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Internship Opportunities
            </h1>
            <p className="text-muted-foreground">
              Find your perfect internship match
            </p>
          </div>
          {isBusiness && (
            <Button 
              onClick={() => navigate('/internships/create')}
              className="rounded-full btn-hover-lift"
              data-testid="create-internship-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Post Internship
            </Button>
          )}
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search by title, location, or skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 rounded-full"
            data-testid="search-internships-input"
          />
        </div>

        {/* AI Recommendations Banner */}
        {user?.user_type === 'student' && !user?.is_premium && (
          <Card className="mb-6 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
            <CardContent className="py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">Get AI-Powered Recommendations</p>
                  <p className="text-sm text-muted-foreground">
                    Let AI find the best internships for your profile
                  </p>
                </div>
              </div>
              <Button 
                onClick={() => navigate('/premium')}
                className="rounded-full"
                data-testid="upgrade-premium-btn"
              >
                Upgrade
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Internships List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredInternships.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Briefcase className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No internships found</h3>
              <p className="text-muted-foreground">
                {searchQuery ? 'Try adjusting your search' : 'Check back soon for new opportunities'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredInternships.map((intern) => (
              <InternshipCard 
                key={intern.internship_id} 
                internship={intern} 
                onClick={() => navigate(`/internships/${intern.internship_id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

const InternshipCard = ({ internship, onClick }) => {
  return (
    <Card 
      className="card-hover cursor-pointer"
      onClick={onClick}
      data-testid={`internship-card-${internship.internship_id}`}
    >
      <CardContent className="p-6">
        <div className="flex gap-4">
          <Avatar className="w-14 h-14">
            <AvatarImage src={internship.business_photo} />
            <AvatarFallback className="bg-primary/10 text-primary">
              {internship.business_name?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-lg" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {internship.title}
                </h3>
                <p className="text-muted-foreground">{internship.business_name}</p>
              </div>
              <Badge variant="secondary" className="shrink-0">
                {internship.applications_count} applicants
              </Badge>
            </div>

            <p className="mt-2 text-sm text-foreground line-clamp-2">
              {internship.description}
            </p>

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
                <Calendar className="w-4 h-4" />
                <span>Deadline: {new Date(internship.deadline).toLocaleDateString()}</span>
              </div>
            </div>

            {internship.skills_required?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {internship.skills_required.slice(0, 4).map((skill, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {skill}
                  </Badge>
                ))}
                {internship.skills_required.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{internship.skills_required.length - 4} more
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default InternshipsPage;
