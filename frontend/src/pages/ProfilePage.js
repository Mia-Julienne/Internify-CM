import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import PostCard from '../components/feed/PostCard';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  Loader2, MapPin, Calendar, Link as LinkIcon, 
  UserPlus, UserMinus, MessageSquare, Edit, 
  Briefcase, GraduationCap, CheckCircle, Crown 
} from 'lucide-react';
import { toast } from 'sonner';

const ProfilePage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { api, user: currentUser } = useAuth();
  
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const isOwnProfile = !userId || userId === currentUser?.user_id;
  const targetUserId = userId || currentUser?.user_id;

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const [profileRes, postsRes] = await Promise.all([
          api.get(`/users/${targetUserId}`),
          api.get(`/posts/user/${targetUserId}`)
        ]);
        setProfile(profileRes.data);
        setPosts(postsRes.data);

        if (!isOwnProfile) {
          const followRes = await api.get(`/follow/check/${targetUserId}`);
          setIsFollowing(followRes.data.is_following);
        }
      } catch (error) {
        toast.error('Failed to load profile');
        navigate('/feed');
      } finally {
        setLoading(false);
      }
    };

    if (targetUserId) {
      fetchProfile();
    }
  }, [targetUserId, isOwnProfile]);

  const handleFollow = async () => {
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await api.delete(`/follow/${targetUserId}`);
        setIsFollowing(false);
        setProfile(prev => ({ ...prev, followers_count: prev.followers_count - 1 }));
        toast.success('Unfollowed successfully');
      } else {
        await api.post(`/follow/${targetUserId}`);
        setIsFollowing(true);
        setProfile(prev => ({ ...prev, followers_count: prev.followers_count + 1 }));
        toast.success('Followed successfully');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    } finally {
      setFollowLoading(false);
    }
  };

  const handlePostDeleted = (postId) => {
    setPosts(prev => prev.filter(p => p.post_id !== postId));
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

  if (!profile) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Profile not found</p>
        </div>
      </MainLayout>
    );
  }

  const isStudent = profile.user_type === 'student';

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto" data-testid="profile-page">
        {/* Cover Photo */}
        <div className="profile-cover rounded-xl mb-4 relative">
          {profile.cover_photo ? (
            <img src={profile.cover_photo} alt="Cover" className="w-full h-full object-cover rounded-xl" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/30 to-accent/30 rounded-xl" />
          )}
        </div>

        {/* Profile Header */}
        <div className="px-4 pb-6 -mt-16 relative">
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <Avatar className="w-32 h-32 border-4 border-background shadow-lg">
              <AvatarImage src={profile.profile_photo} alt={profile.full_name} />
              <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
                {profile.full_name?.charAt(0)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {profile.full_name}
                </h1>
                {profile.is_verified && (
                  <CheckCircle className="w-5 h-5 text-primary fill-primary/20" />
                )}
                {profile.is_premium && (
                  <Crown className="w-5 h-5 text-yellow-500" />
                )}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                {isStudent ? (
                  <GraduationCap className="w-4 h-4" />
                ) : (
                  <Briefcase className="w-4 h-4" />
                )}
                <span>{isStudent ? 'Student' : profile.company_name || 'Business'}</span>
              </div>
            </div>

            <div className="flex gap-2">
              {isOwnProfile ? (
                <Button 
                  variant="outline" 
                  onClick={() => navigate('/settings')}
                  className="rounded-full"
                  data-testid="edit-profile-btn"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              ) : (
                <>
                  <Button
                    variant={isFollowing ? 'outline' : 'default'}
                    onClick={handleFollow}
                    disabled={followLoading}
                    className="rounded-full"
                    data-testid="follow-btn"
                  >
                    {followLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="w-4 h-4 mr-2" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Follow
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate(`/messages/${targetUserId}`)}
                    className="rounded-full"
                    data-testid="message-btn"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="mt-4 text-foreground">{profile.bio}</p>
          )}

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-muted-foreground">
            {profile.location && (
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{profile.location}</span>
              </div>
            )}
            {profile.website && (
              <div className="flex items-center gap-1">
                <LinkIcon className="w-4 h-4" />
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {profile.website.replace(/^https?:\/\//, '')}
                </a>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>Joined {new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-6 mt-4">
            <button 
              className="hover:underline"
              onClick={() => navigate(`/followers/${targetUserId}`)}
              data-testid="followers-count"
            >
              <span className="font-bold">{profile.followers_count}</span>{' '}
              <span className="text-muted-foreground">Followers</span>
            </button>
            <button 
              className="hover:underline"
              onClick={() => navigate(`/following/${targetUserId}`)}
              data-testid="following-count"
            >
              <span className="font-bold">{profile.following_count}</span>{' '}
              <span className="text-muted-foreground">Following</span>
            </button>
            <div data-testid="posts-count">
              <span className="font-bold">{profile.posts_count}</span>{' '}
              <span className="text-muted-foreground">Posts</span>
            </div>
          </div>

          {/* Skills */}
          {profile.skills?.length > 0 && (
            <div className="mt-4">
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, i) => (
                  <Badge key={i} variant="secondary" className="skill-tag">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="posts" className="mt-6">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
            <TabsTrigger 
              value="posts" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
            >
              Posts
            </TabsTrigger>
            {isStudent ? (
              <TabsTrigger 
                value="applications" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
              >
                Applications ({profile.internships_applied})
              </TabsTrigger>
            ) : (
              <TabsTrigger 
                value="candidates" 
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
              >
                Candidates ({profile.candidates_count})
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="posts" className="mt-4">
            {posts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">No posts yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard 
                    key={post.post_id} 
                    post={post}
                    onDelete={handlePostDeleted}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="applications" className="mt-4">
            {isOwnProfile && isStudent ? (
              <ApplicationsList />
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Private information</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="candidates" className="mt-4">
            {isOwnProfile && !isStudent ? (
              <CandidatesList />
            ) : (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Private information</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
};

const ApplicationsList = () => {
  const { api } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const response = await api.get('/applications/student');
        setApplications(response.data);
      } catch (error) {
        console.error('Failed to fetch applications:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No applications yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => (
        <Card key={app.application_id} className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{app.internship_title}</h4>
              <p className="text-sm text-muted-foreground">
                Applied {new Date(app.created_at).toLocaleDateString()}
              </p>
            </div>
            <Badge variant={
              app.status === 'accepted' ? 'default' :
              app.status === 'declined' ? 'destructive' : 'secondary'
            }>
              {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
            </Badge>
          </div>
        </Card>
      ))}
    </div>
  );
};

const CandidatesList = () => {
  const { api } = useAuth();
  const navigate = useNavigate();
  const [internships, setInternships] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInternships = async () => {
      try {
        const response = await api.get('/internships/business/mine');
        setInternships(response.data);
      } catch (error) {
        console.error('Failed to fetch internships:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchInternships();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (internships.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No internships posted yet</p>
          <Button className="mt-4" onClick={() => navigate('/internships/create')}>
            Post an Internship
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {internships.map((intern) => (
        <Card 
          key={intern.internship_id} 
          className="p-4 cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => navigate(`/internships/${intern.internship_id}/applications`)}
        >
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{intern.title}</h4>
              <p className="text-sm text-muted-foreground">{intern.location}</p>
            </div>
            <Badge variant="secondary">
              {intern.applications_count} applicants
            </Badge>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default ProfilePage;
