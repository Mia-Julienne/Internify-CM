import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent } from '../ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import { Loader2, ImagePlus, Send, Video, X, Smile } from 'lucide-react';
import { toast } from 'sonner';

// Common emojis for quick access
const EMOJI_LIST = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂',
  '😉', '😍', '🥰', '😘', '😗', '🤗', '🤔', '🤨', '😐', '😑',
  '😶', '🙄', '😏', '😣', '😥', '😮', '🤐', '😯', '😪', '😫',
  '🥱', '😴', '😌', '😛', '😜', '😝', '🤤', '😒', '😓', '😔',
  '👍', '👎', '👏', '🙌', '🤝', '🙏', '✨', '🎉', '🎊', '💯',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💔', '❣️',
  '💼', '📚', '🎓', '💻', '📈', '🚀', '⭐', '🌟', '💡', '🔥'
];

const CreatePost = ({ onPostCreated }) => {
  const { api, user } = useAuth();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]); // {url, type, file}
  const [emojiOpen, setEmojiOpen] = useState(false);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const textareaRef = useRef(null);

  const handleImageSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Limit to 4 images
    if (mediaFiles.filter(m => m.type === 'image').length + files.length > 4) {
      toast.error('Maximum 4 images allowed');
      return;
    }

    setUploading(true);
    
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        continue;
      }
      
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image must be less than 10MB');
        continue;
      }

      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await api.post('/upload/image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        
        setMediaFiles(prev => [...prev, {
          url: response.data.url,
          type: 'image',
          preview: URL.createObjectURL(file)
        }]);
        toast.success('Image uploaded!');
      } catch (error) {
        toast.error('Failed to upload image');
      }
    }
    
    setUploading(false);
    e.target.value = '';
  };

  const handleVideoSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Only 1 video allowed
    if (mediaFiles.some(m => m.type === 'video')) {
      toast.error('Only 1 video allowed per post');
      return;
    }

    if (!file.type.startsWith('video/')) {
      toast.error('Please select a video file');
      return;
    }
    
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Video must be less than 50MB');
      return;
    }

    setUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post('/upload/video', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setMediaFiles(prev => [...prev, {
        url: response.data.url,
        type: 'video',
        preview: URL.createObjectURL(file)
      }]);
      toast.success('Video uploaded!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload video');
    }
    
    setUploading(false);
    e.target.value = '';
  };

  const removeMedia = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const insertEmoji = (emoji) => {
    const textarea = textareaRef.current;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newContent = content.substring(0, start) + emoji + content.substring(end);
      setContent(newContent);
      // Set cursor position after emoji
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
        textarea.focus();
      }, 0);
    } else {
      setContent(prev => prev + emoji);
    }
    setEmojiOpen(false);
  };

  const handleSubmit = async () => {
    if (!content.trim() && mediaFiles.length === 0) return;

    setLoading(true);
    try {
      await api.post('/posts', {
        content: content.trim(),
        media_urls: mediaFiles.map(m => m.url),
        media_types: mediaFiles.map(m => m.type),
        is_internship: false
      });
      setContent('');
      setMediaFiles([]);
      toast.success('Post created!');
      onPostCreated?.();
    } catch (error) {
      toast.error('Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSubmit();
    }
  };

  return (
    <Card data-testid="create-post-card">
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={user?.profile_photo} alt={user?.full_name} />
            <AvatarFallback className="bg-primary/10 text-primary">
              {user?.full_name?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <Textarea
              ref={textareaRef}
              placeholder="What's on your mind? Use @ to tag people"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyPress={handleKeyPress}
              className="min-h-[80px] resize-none border-0 p-0 focus-visible:ring-0 text-base"
              data-testid="post-content-input"
            />
            
            {/* Media Previews */}
            {mediaFiles.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {mediaFiles.map((media, i) => (
                  <div key={i} className="relative group rounded-lg overflow-hidden">
                    {media.type === 'image' ? (
                      <img 
                        src={media.preview || media.url} 
                        alt="Preview" 
                        className="w-full h-32 object-cover"
                      />
                    ) : (
                      <video 
                        src={media.preview || media.url} 
                        className="w-full h-32 object-cover"
                        controls
                      />
                    )}
                    <button
                      onClick={() => removeMedia(i)}
                      className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            {/* Upload in progress indicator */}
            {uploading && (
              <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading media...
              </div>
            )}
            
            <div className="flex items-center justify-between mt-3 pt-3 border-t">
              <div className="flex items-center gap-1">
                {/* Image upload */}
                <input
                  type="file"
                  ref={imageInputRef}
                  onChange={handleImageSelect}
                  accept="image/*"
                  multiple
                  className="hidden"
                />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="rounded-full"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploading}
                  data-testid="image-upload-btn"
                >
                  <ImagePlus className="w-5 h-5 text-primary" />
                </Button>
                
                {/* Video upload */}
                <input
                  type="file"
                  ref={videoInputRef}
                  onChange={handleVideoSelect}
                  accept="video/*"
                  className="hidden"
                />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="rounded-full"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={uploading || mediaFiles.some(m => m.type === 'video')}
                  data-testid="video-upload-btn"
                >
                  <Video className="w-5 h-5 text-blue-500" />
                </Button>
                
                {/* Emoji picker */}
                <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="rounded-full"
                      data-testid="emoji-picker-btn"
                    >
                      <Smile className="w-5 h-5 text-yellow-500" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-2" align="start">
                    <div className="grid grid-cols-10 gap-1">
                      {EMOJI_LIST.map((emoji, i) => (
                        <button
                          key={i}
                          onClick={() => insertEmoji(emoji)}
                          className="p-1 hover:bg-muted rounded text-xl transition-transform hover:scale-125"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
              
              <Button
                onClick={handleSubmit}
                disabled={(!content.trim() && mediaFiles.length === 0) || loading || uploading}
                className="rounded-full"
                data-testid="submit-post-btn"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Post
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CreatePost;
