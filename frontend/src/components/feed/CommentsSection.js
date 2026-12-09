import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';

const CommentsSection = ({ postId, onCommentAdded }) => {
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const response = await api.get(`/posts/${postId}/comments`);
        setComments(response.data);
      } catch (error) {
        console.error('Failed to fetch comments:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchComments();
  }, [postId]);

  const handleSubmit = async () => {
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const response = await api.post(`/posts/${postId}/comments`, {
        content: newComment.trim()
      });
      
      setComments(prev => [{
        comment_id: response.data.comment_id,
        post_id: postId,
        user_id: user.user_id,
        user_name: user.full_name,
        user_photo: user.profile_photo,
        content: newComment.trim(),
        created_at: new Date().toISOString()
      }, ...prev]);
      
      setNewComment('');
      onCommentAdded?.();
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
    return date.toLocaleDateString();
  };

  return (
    <div className="mt-4 pt-4 border-t" data-testid="comments-section">
      {/* Add Comment */}
      <div className="flex gap-2 mb-4">
        <Avatar className="w-8 h-8">
          <AvatarImage src={user?.profile_photo} alt={user?.full_name} />
          <AvatarFallback className="text-xs bg-primary/10 text-primary">
            {user?.full_name?.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 flex gap-2">
          <Input
            placeholder="Write a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 h-8 text-sm rounded-full"
            data-testid="comment-input"
          />
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!newComment.trim() || submitting}
            className="rounded-full h-8 px-3"
            data-testid="submit-comment-btn"
          >
            {submitting ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Send className="w-3 h-3" />
            )}
          </Button>
        </div>
      </div>

      {/* Comments List */}
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-2">
          No comments yet. Be the first to comment!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.comment_id} className="flex gap-2" data-testid={`comment-${comment.comment_id}`}>
              <Avatar 
                className="w-8 h-8 cursor-pointer"
                onClick={() => navigate(`/profile/${comment.user_id}`)}
              >
                <AvatarImage src={comment.user_photo} alt={comment.user_name} />
                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                  {comment.user_name?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 bg-muted rounded-xl px-3 py-2">
                <div className="flex items-center gap-2">
                  <button 
                    className="text-sm font-medium hover:underline"
                    onClick={() => navigate(`/profile/${comment.user_id}`)}
                  >
                    {comment.user_name}
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {formatTimeAgo(comment.created_at)}
                  </span>
                </div>
                <p className="text-sm mt-1">{comment.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentsSection;
