import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import PostCard from '../components/feed/PostCard';
import CreatePost from '../components/feed/CreatePost';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Loader2, RefreshCw, TrendingUp, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const FeedPage = () => {
  const { api, user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('feed');

  const fetchPosts = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    else setRefreshing(true);
    
    try {
      const endpoint = activeTab === 'feed' ? '/posts/feed' : '/posts/explore';
      const response = await api.get(endpoint);
      setPosts(response.data);
    } catch (error) {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [activeTab]);

  const handlePostCreated = () => {
    fetchPosts(false);
  };

  const handlePostDeleted = (postId) => {
    setPosts(prev => prev.filter(p => p.post_id !== postId));
  };

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto" data-testid="feed-page">
        {/* Tabs */}
        <div className="flex items-center gap-4 mb-6 sticky top-0 z-10 bg-background/80 backdrop-blur-xl py-4 -mx-4 px-4">
          <Button
            variant={activeTab === 'feed' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('feed')}
            className="rounded-full"
            data-testid="feed-tab"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            My Feed
          </Button>
          <Button
            variant={activeTab === 'explore' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('explore')}
            className="rounded-full"
            data-testid="explore-tab"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Explore
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => fetchPosts(false)}
            disabled={refreshing}
            className="ml-auto rounded-full"
            data-testid="refresh-btn"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </Button>
        </div>

        {/* Create Post */}
        <CreatePost onPostCreated={handlePostCreated} />

        {/* Posts */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : posts.length === 0 ? (
          <Card className="mt-6">
            <CardContent className="py-12 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
              <p className="text-muted-foreground">
                {activeTab === 'feed' 
                  ? 'Follow some users or create your first post!'
                  : 'Be the first to share something!'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 mt-6">
            {posts.map((post) => (
              <PostCard 
                key={post.post_id} 
                post={post} 
                onDelete={handlePostDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default FeedPage;
