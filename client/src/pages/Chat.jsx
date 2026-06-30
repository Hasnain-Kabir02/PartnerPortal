import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, MessageCircle, AlertCircle } from 'lucide-react';

const Chat = () => {
  const { user, API_URL } = useAuth();
  const [leads, setLeads] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const messagesEndRef = useRef(null);

  // Fetch accessible leads for conversation list
  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await fetch(`${API_URL}/leads`, { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setLeads(data.leads);
          if (data.leads.length > 0) {
            setSelectedLead(data.leads[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch leads for chat:', err);
      } finally {
        setLoadingLeads(false);
      }
    };
    fetchLeads();
  }, []);

  // Fetch messages for selected lead
  const fetchMessages = async (leadId, showLoader = false) => {
    if (!leadId) return;
    if (showLoader) setLoadingMessages(true);
    try {
      const res = await fetch(`${API_URL}/messages/${leadId}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      if (showLoader) setLoadingMessages(false);
    }
  };

  // Poll for new messages every 5 seconds for the active thread
  useEffect(() => {
    if (!selectedLead) return;
    
    fetchMessages(selectedLead.id, true);

    const interval = setInterval(() => {
      fetchMessages(selectedLead.id, false);
    }, 5000);

    return () => clearInterval(interval);
  }, [selectedLead]);

  // Scroll to bottom when message history updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessageText.trim() || !selectedLead) return;

    const messageText = newMessageText;
    setNewMessageText(''); // Clear input

    try {
      const res = await fetch(`${API_URL}/messages/${selectedLead.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message_text: messageText }),
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        // Append sent message immediately for snappy UI feel
        setMessages((prev) => [...prev, data.message]);
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loadingLeads) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500 dark:text-gray-400">
        Loading conversations...
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-10rem)] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden bg-white dark:bg-[#111827]/30 backdrop-blur-md">
      {/* Leads List Sidepanel */}
      <div className="w-1/3 border-r border-gray-200 dark:border-gray-800 flex flex-col bg-gray-50/50 dark:bg-gray-900/10">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 text-left">
          <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span>Active Deal Chats</span>
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800/40">
          {leads.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400 dark:text-gray-500">
              No active deals available.
            </div>
          ) : (
            leads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={`w-full text-left p-4 hover:bg-gray-100 dark:hover:bg-gray-800/40 transition-colors duration-150 flex flex-col gap-1 cursor-pointer ${
                  selectedLead?.id === lead.id ? 'bg-primary/5 dark:bg-primary/5 border-l-4 border-primary' : 'border-l-4 border-transparent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{lead.company}</span>
                  <span className="text-[9px] text-gray-400 dark:text-gray-500 font-medium bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded capitalize">
                    {lead.status.toLowerCase()}
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate">Lead Ref: {lead.name}</span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Message Chat Window */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#090d16]/30">
        {selectedLead ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between text-left">
              <div>
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">{selectedLead.company}</h3>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                  Contact: {selectedLead.name} ({selectedLead.email})
                </p>
              </div>
            </div>

            {/* Message Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              {loadingMessages ? (
                <div className="text-center text-xs text-gray-400 dark:text-gray-500 py-6">
                  Loading chat history...
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-gray-400 dark:text-gray-500">
                  <MessageCircle className="w-10 h-10 stroke-[1.5] text-primary/30 mb-2" />
                  <p className="text-xs font-medium">No messages yet. Send a note to kickstart the conversation.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOwn = msg.sender_id === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3 max-w-[80%] ${isOwn ? 'ml-auto flex-row-reverse text-right' : 'text-left'}`}
                    >
                      <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 flex-shrink-0 flex items-center justify-center text-[10px] font-bold">
                        {getInitials(msg.sender_name)}
                      </div>
                      <div>
                        <div className="flex items-baseline gap-2 mb-1 justify-end flex-row-reverse">
                          <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300">{msg.sender_name}</span>
                          <span className="text-[9px] text-gray-400 dark:text-gray-500">
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-xs ${
                            isOwn
                              ? 'bg-primary/20 text-primary border border-primary/30 rounded-tr-none'
                              : 'bg-gray-100 dark:bg-gray-900/60 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-gray-800/80 rounded-tl-none'
                          }`}
                        >
                          <p className="whitespace-pre-line leading-relaxed">{msg.message_text}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  placeholder="Type a message..."
                  className="w-full pl-4 pr-12 py-3 text-xs bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
                />
                <button
                  type="submit"
                  className="absolute right-2 p-2 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 rounded-lg cursor-pointer transition-colors duration-150"
                  title="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 p-6">
            <AlertCircle className="w-10 h-10 stroke-[1.5] text-primary/30 mb-2" />
            <p className="text-xs font-semibold">Select a deal conversation from the list to start messaging.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
