import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { 
  Loader2, Search as SearchIcon, Users, Briefcase, 
  MapPin, GraduationCap, Building2 
} from 'lucide-react';
import { toast } from 'sonner';

const SearchPage = () => {
  const navigate = useNavigate();
  const { api } = useAuth();
  
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('users');

  const handleSearch = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const [usersRes, internshipsRes] = await Promise.all([
        api.get(`/users/search/${encodeURIComponent(query)}`),
        api.get('/internships')
      ]);
      
      setUsers(usersRes.data);
      
      // Filter internships by query
      const filtered = internshipsRes.data.filter(i =>
        i.title.toLowerCase().includes(query.toLowerCase()) ||
        i.location.toLowerCase().includes(query.toLowerCase()) ||
        i.skills_required.some(s => s.toLowerCase().includes(query.toLowerCase()))
      );
      setInternships(filtered);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto" data-testid="search-page">
        <h1 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Search
        </h1>

        {/* Search Input */}
        <div className="flex gap-2 mb-6">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search users, companies, or internships..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-12 h-12 rounded-full"
              data-testid="search-input"
            />
          </div>
          <Button 
            onClick={handleSearch}
            disabled={!query.trim() || loading}
            className="rounded-full px-6"
            data-testid="search-btn"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
          </Button>
        </div>

        {/* Results */}
        {(users.length > 0 || internships.length > 0) && (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start mb-4">
              <TabsTrigger value="users" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Users ({users.length})
              </TabsTrigger>
              <TabsTrigger value="internships" className="flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                Internships ({internships.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="users">
              {users.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    No users found
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {users.map((user) => (
                    <Card 
                      key={user.user_id}
                      className="cursor-pointer hover:border-primary/30 transition-colors"
                      onClick={() => navigate(`/profile/${user.user_id}`)}
                      data-testid={`user-result-${user.user_id}`}
                    >
                      <CardContent className="p-4 flex items-center gap-4">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={user.profile_photo} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {user.full_name?.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold">{user.full_name}</p>
                            {user.user_type === 'student' ? (
                              <GraduationCap className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <Building2 className="w-4 h-4 text-muted-foreground" />
                            )}
                          </div>
                          {user.company_name && (
                            <p className="text-sm text-muted-foreground">{user.company_name}</p>
                          )}
                          {user.location && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                              <MapPin className="w-3 h-3" />
                              {user.location}
                            </p>
                          )}
                        </div>
                        <Badge variant="secondary">
                          {user.followers_count} followers
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="internships">
              {internships.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    No internships found
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {internships.map((intern) => (
                    <Card 
                      key={intern.internship_id}
                      className="cursor-pointer hover:border-primary/30 transition-colors"
                      onClick={() => navigate(`/internships/${intern.internship_id}`)}
                      data-testid={`internship-result-${intern.internship_id}`}
                    >
                      <CardContent className="p-4">
                        <h3 className="font-semibold">{intern.title}</h3>
                        <p className="text-sm text-muted-foreground">{intern.business_name}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {intern.location}
                          </span>
                          <Badge variant="secondary" className="text-xs">
                            {intern.applications_count} applicants
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}

        {/* Empty State */}
        {!loading && users.length === 0 && internships.length === 0 && query && (
          <Card>
            <CardContent className="py-12 text-center">
              <SearchIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No results found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search terms
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
};

export default SearchPage;
