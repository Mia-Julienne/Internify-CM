import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../ui/dropdown-menu';
import { 
  Heart, MessageCircle, Share2, Repeat2, 
  MoreHorizontal, Trash2, Briefcase, Loader2 
} from 'lucide-react';
import { toast } from 'sonner';
import CommentsSection from './CommentsSection';

const PostCard = ({ post, onDelete }) => {
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [liked, setLiked] = useState(post.is_liked);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [reposted, setReposted] = useState(post.is_reposted);
  const [repostsCount, setRepostsCount] = useState(post.reposts_count);
  const [showComments, setShowComments] = useState(false);
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [likeLoading, setLikeLoading] = useState(false);
  const [repostLoading, setRepostLoading] = useState(false);

  const isOwnPost = post.user_id === user?.user_id;

  const handleLike = async () => {
    if (likeLoading) return;
    setLikeLoading(true);
    
    try {
      if (liked) {
        await api.delete(`/posts/${post.post_id}/like`);
        setLiked(false);
        setLikesCount(prev => prev - 1);
      } else {
        await api.post(`/posts/${post.post_id}/like`);
        setLiked(true);
        setLikesCount(prev => prev + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    } finally {
      setLikeLoading(false);
    }
  };

  const handleRepost = async () => {
    if (repostLoading) return;
    setRepostLoading(true);
    
    try {
      if (reposted) {
        await api.delete(`/posts/${post.post_id}/repost`);
        setReposted(false);
        setRepostsCount(prev => prev - 1);
      } else {
        await api.post(`/posts/${post.post_id}/repost`);
        setReposted(true);
        setRepostsCount(prev => prev + 1);
        toast.success('Reposted!');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Action failed');
    } finally {
      setRepostLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await api.post(`/posts/${post.post_id}/share`);
      
      // Copy to clipboard or use share API
      if (navigator.share) {
        await navigator.share({
          title: 'Check out this post on Internify CM',
          text: post.content.substring(0, 100),
          url: window.location.origin + '/feed'
        });
      } else {
        await navigator.clipboard.writeText(window.location.origin + '/feed');
        toast.success('Link copied to clipboard!');
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/posts/${post.post_id}`);
      toast.success('Post deleted');
      onDelete?.(post.post_id);
    } catch (error) {
      toast.error('Failed to delete post');
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
    return date.toLocaleDateString();
  };

  return (
    <Card className="post-card" data-testid={`post-card-${post.post_id}`}>
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar 
              className="w-12 h-12 cursor-pointer"
              onClick={() => navigate(`/profile/${post.user_id}`)}
            >
              <AvatarImage src={post.user_photo} alt={post.user_name} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {post.user_name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div>
              <div className="flex items-center gap-2">
                <button 
                  className="font-semibold hover:underline"
                  onClick={() => navigate(`/profile/${post.user_id}`)}
                >
                  {post.user_name}
                </button>
                {post.user_type === 'business' && (
                  <Badge variant="secondary" className="text-xs">
                    <Briefcase className="w-3 h-3 mr-1" />
                    Business
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatTimeAgo(post.created_at)}
              </p>
            </div>
          </div>

          {isOwnPost && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem 
                  onClick={handleDelete}
                  className="text-destructive"
                  data-testid="delete-post-btn"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete post
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Content */}
        <div className="mt-3">
          <p className="whitespace-pre-wrap">{post.content}</p>
          
          {/* Internship Badge */}
          {post.is_internship && post.internship_id && (
            <Button
              variant="outline"
              className="mt-3 rounded-full"
              onClick={() => navigate(`/internships/${post.internship_id}`)}
              data-testid="view-internship-btn"
            >
              <Briefcase className="w-4 h-4 mr-2" />
              View Internship Details
            </Button>
          )}

          {/* Media */}
          {post.media_urls?.length > 0 && (
            <div className={`mt-3 grid gap-2 ${post.media_urls.length > 1 ? 'grid-cols-2' : ''}`}>
              {post.media_urls.map((url, i) => {
                const mediaType = post.media_types?.[i] || 'image';
                return mediaType === 'video' ? (
                  <video 
                    key={i}
                    src={url} 
                    controls
                    className="rounded-lg max-h-96 w-full object-cover bg-black"
                    preload="metadata"
                  />
                ) : (
                  <img 
                    key={i}
                    src={url} 
                    alt="Post media" 
                    className="rounded-lg max-h-96 w-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => window.open(url, '_blank')}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t">
          <button
            onClick={handleLike}
            disabled={likeLoading}
            className={`action-btn ${liked ? 'liked' : ''}`}
            data-testid="like-btn"
          >
            {likeLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            )}
            <span>{likesCount}</span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="action-btn"
            data-testid="comment-btn"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{commentsCount}</span>
          </button>

          <button
            onClick={handleRepost}
            disabled={repostLoading}
            className={`action-btn ${reposted ? 'reposted' : ''}`}
            data-testid="repost-btn"
          >
            {repostLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Repeat2 className="w-4 h-4" />
            )}
            <span>{repostsCount}</span>
          </button>

          <button
            onClick={handleShare}
            className="action-btn"
            data-testid="share-btn"
          >
            <Share2 className="w-4 h-4" />
            <span>{post.shares_count}</span>
          </button>
        </div>

        {/* Comments Section */}
        {showComments && (
          <CommentsSection 
            postId={post.post_id} 
            onCommentAdded={() => setCommentsCount(prev => prev + 1)}
          />
        )}
      </CardContent>
    </Card>
  );
};

export default PostCard;
