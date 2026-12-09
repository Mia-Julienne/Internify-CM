import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { ScrollArea } from '../components/ui/scroll-area';
import { Loader2, Send, ArrowLeft, MessageSquare, Check, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

// Read receipt component: 1 tick = sent, 2 ticks = delivered, 2 green ticks = read
const ReadReceipt = ({ isRead, isDelivered, isSent }) => {
  if (isRead) {
    return <CheckCheck className="w-4 h-4 text-green-500" />; // 2 green ticks
  }
  if (isDelivered) {
    return <CheckCheck className="w-4 h-4 text-muted-foreground" />; // 2 gray ticks
  }
  if (isSent) {
    return <Check className="w-4 h-4 text-muted-foreground" />; // 1 gray tick
  }
  return null;
};

const MessagesPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const messagesEndRef = useRef(null);

  const fetchConversations = useCallback(async () => {
    try {
      const response = await api.get('/messages/conversations');
      setConversations(response.data);
    } catch (error) {
      console.error('Failed to fetch conversations:', error);
    }
  }, [api]);

  const fetchMessages = useCallback(async (convId) => {
    try {
      const response = await api.get(`/messages/${convId}`);
      setMessages(response.data);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  }, [api]);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchConversations();
      setLoading(false);
    };
    init();
  }, [fetchConversations]);

  useEffect(() => {
    if (conversationId) {
      const conv = conversations.find(c => 
        c.conversation_id === conversationId || c.participant_id === conversationId
      );
      if (conv) {
        setSelectedConversation(conv);
        fetchMessages(conv.conversation_id);
      } else if (conversationId && conversationId !== 'new') {
        // It's a user ID, create conversation identifier
        const participants = [user.user_id, conversationId].sort();
        const convId = `${participants[0]}_${participants[1]}`;
        setSelectedConversation({ 
          conversation_id: convId, 
          participant_id: conversationId,
          participant_name: 'Loading...',
          participant_photo: ''
        });
        fetchMessages(convId);
        
        // Fetch user info
        api.get(`/users/${conversationId}`).then(res => {
          setSelectedConversation(prev => ({
            ...prev,
            participant_name: res.data.full_name,
            participant_photo: res.data.profile_photo
          }));
        }).catch(() => {});
      }
    }
  }, [conversationId, conversations, fetchMessages, user.user_id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Listen for new messages via WebSocket
  useEffect(() => {
    const handleNewMessage = (event) => {
      const newMsg = event.detail;
      if (selectedConversation && newMsg.conversation_id === selectedConversation.conversation_id) {
        setMessages(prev => [...prev, {
          message_id: newMsg.message_id,
          conversation_id: newMsg.conversation_id,
          sender_id: newMsg.sender_id,
          sender_name: newMsg.sender_name,
          sender_photo: newMsg.sender_photo,
          receiver_id: user.user_id,
          content: newMsg.content,
          is_read: true,
          created_at: newMsg.created_at
        }]);
      }
      fetchConversations();
    };

    window.addEventListener('newMessage', handleNewMessage);
    return () => window.removeEventListener('newMessage', handleNewMessage);
  }, [selectedConversation, fetchConversations, user.user_id]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    setSending(true);
    try {
      await api.post('/messages', {
        receiver_id: selectedConversation.participant_id,
        content: newMessage.trim()
      });
      
      setMessages(prev => [...prev, {
        message_id: Date.now().toString(),
        conversation_id: selectedConversation.conversation_id,
        sender_id: user.user_id,
        sender_name: user.full_name,
        sender_photo: user.profile_photo,
        receiver_id: selectedConversation.participant_id,
        content: newMessage.trim(),
        is_read: false,
        is_delivered: selectedConversation.is_online || false,
        created_at: new Date().toISOString()
      }]);
      
      setNewMessage('');
      fetchConversations();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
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
      <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)]" data-testid="messages-page">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full">
          {/* Conversations List */}
          <Card className="md:col-span-1 overflow-hidden">
            <CardContent className="p-0 h-full">
              <div className="p-4 border-b">
                <h2 className="font-semibold" style={{ fontFamily: 'Manrope, sans-serif' }}>Messages</h2>
              </div>
              <ScrollArea className="h-[calc(100%-60px)]">
                {conversations.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No conversations yet</p>
                    <p className="text-xs mt-1">Follow users to start messaging</p>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.conversation_id}
                      className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-muted/50 transition-colors border-b ${
                        selectedConversation?.conversation_id === conv.conversation_id ? 'bg-muted' : ''
                      }`}
                      onClick={() => navigate(`/messages/${conv.participant_id}`)}
                      data-testid={`conversation-${conv.conversation_id}`}
                    >
                      <div className="relative">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={conv.participant_photo} />
                          <AvatarFallback>{conv.participant_name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        {/* Online indicator */}
                        {conv.is_online && (
                          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm truncate">{conv.participant_name}</p>
                          {conv.unread_count > 0 && (
                            <span className="w-5 h-5 bg-primary rounded-full text-xs text-primary-foreground flex items-center justify-center">
                              {conv.unread_count}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Chat Area */}
          <Card className="md:col-span-2 overflow-hidden flex flex-col">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="md:hidden"
                    onClick={() => navigate('/messages')}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div className="relative">
                    <Avatar 
                      className="w-10 h-10 cursor-pointer"
                      onClick={() => navigate(`/profile/${selectedConversation.participant_id}`)}
                    >
                      <AvatarImage src={selectedConversation.participant_photo} />
                      <AvatarFallback>{selectedConversation.participant_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {/* Online indicator */}
                    {selectedConversation.is_online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">{selectedConversation.participant_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedConversation.is_online ? (
                        <span className="text-green-500">Online</span>
                      ) : (
                        'Offline'
                      )}
                    </p>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.message_id}
                        className={`flex ${msg.sender_id === user.user_id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[70%] ${
                          msg.sender_id === user.user_id 
                            ? 'chat-bubble-sent' 
                            : 'chat-bubble-received'
                        } px-4 py-2`}>
                          {/* Shared post preview */}
                          {msg.shared_post && (
                            <div className="bg-black/10 rounded-lg p-2 mb-2 text-xs">
                              <p className="font-medium">{msg.shared_post.user_name}</p>
                              <p className="line-clamp-2 opacity-80">{msg.shared_post.content}</p>
                            </div>
                          )}
                          <p className="text-sm">{msg.content}</p>
                          <div className={`flex items-center justify-end gap-1 mt-1 ${
                            msg.sender_id === user.user_id 
                              ? 'text-primary-foreground/70' 
                              : 'text-muted-foreground'
                          }`}>
                            <span className="text-xs">
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {/* Read receipts - only show for sent messages */}
                            {msg.sender_id === user.user_id && (
                              <ReadReceipt 
                                isRead={msg.is_read} 
                                isDelivered={msg.is_delivered}
                                isSent={true}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="rounded-full"
                      data-testid="message-input"
                    />
                    <Button 
                      onClick={handleSend}
                      disabled={!newMessage.trim() || sending}
                      className="rounded-full"
                      data-testid="send-message-btn"
                    >
                      {sending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a conversation to start messaging</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default MessagesPage;
