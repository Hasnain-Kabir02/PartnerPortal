import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Meetings from './pages/Meetings';
import Invoices from './pages/Invoices';
import Projects from './pages/Projects';
import Agreements from './pages/Agreements';
import Chat from './pages/Chat';
import Settings from './pages/Settings';

// Floating AI assistant icons
import { Sparkles, Bot, Send, X } from 'lucide-react';

const AppContent = () => {
  const { isAuthenticated, loading, user } = useAuth();
  const { darkMode } = useTheme();
  
  // Navigation states
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // AI assistant panel states
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiInput, setAIInput] = useState('');
  const [aiMessages, setAiMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am your Betopia AI copilot. I can summarize pipeline details, draft follow-up templates, or locate at-risk accounts. What would you like to do?',
      suggestions: [
        '📊 Show pipeline summary',
        '✉️ Draft follow-up email',
        '⚠️ Show at-risk deals'
      ]
    }
  ]);

  const handleAISuggestion = (suggestion) => {
    let responseText = '';
    if (suggestion.includes('pipeline')) {
      responseText = 'Based on the sales pipeline, you currently have 6 active deals. 1 is Won (Acme Corp), 1 is in Proposition (Innovate Co), 1 in Qualified (Wayne Enterprises), 1 in Hold (Stark Industries), 1 in EOI (Themis Tech), and 1 Lost (Daily Planet Corp). Total active pipeline value is $442,000.';
    } else if (suggestion.includes('email')) {
      responseText = `Subject: Follow-up on Betopia Automation Proposal\n\nDear Client,\n\nI hope this email finds you well. I wanted to follow up on the custom technology services proposal we sent last week. We are eager to assist you in automating your software workflows.\n\nPlease let me know if you would like to hop on a quick calendar sync to discuss.`;
    } else if (suggestion.includes('risk')) {
      responseText = 'Reviewing logs... 2 leads require immediate attention: Stark Industries ($250,000) and Wayne Enterprises ($120,000) have had no status updates in the last 5 days. Suggest scheduling a follow-up review.';
    } else {
      responseText = `I have received your request: "${suggestion}". How else can I assist you with your partnerships?`;
    }

    setAiMessages(prev => [
      ...prev,
      { sender: 'user', text: classNameCleanText(suggestion) },
      { sender: 'bot', text: responseText }
    ]);
  };

  const classNameCleanText = (str) => {
    return str.replace(/[^\w\s-]/gi, '').trim();
  };

  const handleSendAIMessage = (e) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    const userInput = aiInput;
    setAIInput('');

    handleAISuggestion(userInput);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090d16] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-semibold text-gray-400">Loading session profile...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  // Active page router selector
  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />;
      case 'pipeline':
        return <Pipeline searchTerm={searchTerm} />;
      case 'meetings':
        return <Meetings searchTerm={searchTerm} />;
      case 'invoices':
        return <Invoices searchTerm={searchTerm} />;
      case 'projects':
        return <Projects />;
      case 'agreements':
        return <Agreements />;
      case 'chat':
        return <Chat />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className={`min-h-screen flex bg-gray-50 dark:bg-[#090d16] text-gray-900 dark:text-gray-100 font-sans transition-colors duration-200`}>
      {/* Sidebar navigation */}
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isOpen={isMobileOpen}
        setIsOpen={setIsMobileOpen}
      />

      {/* Main app viewport container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar */}
        <Navbar
          onSearchChange={setSearchTerm}
          searchTerm={searchTerm}
          toggleMobileMenu={() => setIsMobileOpen(!isMobileOpen)}
        />

        {/* Dynamic page content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {renderPage()}
        </main>
      </div>

      {/* Floating AI copilot */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setShowAIPanel(!showAIPanel)}
          className="w-12 h-12 rounded-full bg-gradient-to-r from-primary to-[#00a2ff] hover:from-[#00d8e6] hover:to-[#0088ff] text-gray-950 flex items-center justify-center shadow-lg shadow-primary/30 cursor-pointer active:scale-95 transition-all duration-150 relative group"
          title="Betopia AI assistant"
        >
          <Sparkles className="w-5 h-5 stroke-[2.5]" />
        </button>

        {showAIPanel && (
          <div className="absolute right-0 bottom-14 w-80 sm:w-96 h-120 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#090d16] shadow-2xl flex flex-col overflow-hidden text-left z-50">
            {/* AI Panel Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/35 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">Betopia AI Copilot</h4>
                  <span className="text-[9px] text-green-400 font-semibold block">Online • Ready</span>
                </div>
              </div>
              <button 
                onClick={() => setShowAIPanel(false)}
                className="p-1 rounded-lg text-gray-500 hover:text-white hover:bg-gray-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* AI Panel Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
              {aiMessages.map((msg, i) => (
                <div key={i} className={`flex gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse text-right' : 'text-left'}`}>
                  <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex-shrink-0 flex items-center justify-center text-[10px] font-bold">
                    {msg.sender === 'bot' ? <Bot className="w-3.5 h-3.5 text-primary" /> : 'U'}
                  </div>
                  <div>
                    <div className={`p-3 rounded-2xl text-xs ${
                      msg.sender === 'user'
                        ? 'bg-primary/20 text-primary border border-primary/30 rounded-tr-none'
                        : 'bg-gray-100 dark:bg-gray-900/60 text-gray-800 dark:text-gray-200 border border-gray-250 dark:border-gray-850 rounded-tl-none'
                    }`}>
                      <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                      
                      {/* Interactive Suggestions */}
                      {msg.suggestions && (
                        <div className="mt-3 flex flex-col gap-1.5 items-start">
                          {msg.suggestions.map((s, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleAISuggestion(s)}
                              className="w-full text-left px-2.5 py-1.5 bg-white dark:bg-gray-950 border border-gray-250 dark:border-gray-850 hover:border-primary/45 rounded-lg text-[10px] text-gray-700 dark:text-gray-300 font-semibold cursor-pointer transition-all duration-150"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Panel Input Area */}
            <form onSubmit={handleSendAIMessage} className="p-3 border-t border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20 flex gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAIInput(e.target.value)}
                placeholder="Ask AI Copilot anything..."
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-xl focus:border-primary focus:outline-none text-gray-800 dark:text-gray-200"
              />
              <button
                type="submit"
                className="p-2 bg-gradient-to-r from-primary to-[#00a2ff] hover:from-primary-hover text-gray-950 rounded-lg cursor-pointer transition-colors duration-150"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

const App = () => {
  // We use this local hook setup to let AuthProvider pass the theme toggle down
  const [initDarkMode, setInitDarkMode] = useState(true);

  return (
    <ThemeProvider>
      <AuthProvider setDarkMode={setInitDarkMode}>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
