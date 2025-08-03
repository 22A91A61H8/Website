import React, { useState, useEffect } from 'react';
import './App.css';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Badge } from './components/ui/badge';
import { Progress } from './components/ui/progress';
import { Alert, AlertDescription } from './components/ui/alert';
import { 
  BookOpen, 
  Brain, 
  MessageCircle, 
  Target, 
  Trophy,
  Clock,
  CheckCircle,
  XCircle,
  ArrowRight,
  User,
  LogOut,
  Home,
  BarChart3,
  Lightbulb
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [domains, setDomains] = useState([]);
  const [selectedDomain, setSelectedDomain] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [topics, setTopics] = useState({});
  const [currentMode, setCurrentMode] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState([]);
  const [quizStartTime, setQuizStartTime] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [flashcards, setFlashcards] = useState([]);
  const [currentFlashcardIndex, setCurrentFlashcardIndex] = useState(0);
  const [showFlashcardAnswer, setShowFlashcardAnswer] = useState(false);
  const [mockInterviewQuestions, setMockInterviewQuestions] = useState([]);
  const [currentInterviewIndex, setCurrentInterviewIndex] = useState(0);
  const [interviewAnswers, setInterviewAnswers] = useState([]);

  // Auth functions
  const handleLogin = async (email, password) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      if (response.ok) {
        const user = await response.json();
        setCurrentUser(user);
        setCurrentView('dashboard');
        await loadDomains();
      } else {
        const error = await response.json();
        setError(error.detail || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  };

  const handleRegister = async (username, email, password) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });
      
      if (response.ok) {
        const result = await response.json();
        // Auto login after registration
        await handleLogin(email, password);
      } else {
        const error = await response.json();
        setError(error.detail || 'Registration failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    setLoading(false);
  };

  const loadDomains = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/domains`);
      const data = await response.json();
      setDomains(data.domains);
    } catch (err) {
      setError('Failed to load domains');
    }
  };

  const loadTopics = async (domainId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/domains/${domainId}/topics`);
      const data = await response.json();
      setTopics(prev => ({ ...prev, [domainId]: data.topics }));
    } catch (err) {
      setError('Failed to load topics');
    }
  };

  const startQuiz = async (domain, topic, difficulty = 'beginner') => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/questions/${domain}/${topic}?difficulty=${difficulty}&count=5`);
      const data = await response.json();
      setQuestions(data.questions);
      setCurrentQuestionIndex(0);
      setUserAnswers([]);
      setQuizStartTime(Date.now());
      setCurrentMode('quiz');
      setCurrentView('quiz');
    } catch (err) {
      setError('Failed to load questions');
    }
    setLoading(false);
  };

  const startFlashcards = async (domain, topic, difficulty = 'beginner') => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/flashcards/${domain}/${topic}?difficulty=${difficulty}`);
      const data = await response.json();
      setFlashcards(data.flashcards);
      setCurrentFlashcardIndex(0);
      setShowFlashcardAnswer(false);
      setCurrentMode('flashcards');
      setCurrentView('flashcards');
    } catch (err) {
      setError('Failed to load flashcards');
    }
    setLoading(false);
  };

  const startMockInterview = async (domain) => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/mock-interview/${domain}`);
      const data = await response.json();
      setMockInterviewQuestions(data.questions);
      setCurrentInterviewIndex(0);
      setInterviewAnswers([]);
      setCurrentMode('mock_interview');
      setCurrentView('mock_interview');
    } catch (err) {
      setError('Failed to load interview questions');
    }
    setLoading(false);
  };

  const submitAnswer = (selectedAnswer) => {
    const currentQuestion = questions[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correct_answer;
    const timeSpent = Math.floor((Date.now() - quizStartTime) / 1000);
    
    const answer = {
      question_id: currentQuestion.id,
      user_answer: selectedAnswer,
      is_correct: isCorrect,
      time_taken: Math.max(1, Math.floor(timeSpent / (currentQuestionIndex + 1))) // Time per question so far
    };
    
    setUserAnswers(prev => [...prev, answer]);
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      submitQuizAttempt([...userAnswers, answer]);
    }
  };

  const submitQuizAttempt = async (answers) => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: selectedDomain,
          topic: selectedTopic,
          mode: currentMode,
          responses: answers
        })
      });
      
      const data = await response.json();
      setResults(data.report);
      setCurrentView('results');
    } catch (err) {
      setError('Failed to submit quiz');
    }
    setLoading(false);
  };

  const AuthView = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-slate-800/50 backdrop-blur-lg border-slate-700">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
              <Brain className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl text-white">Smart Learning Platform</CardTitle>
            <CardDescription className="text-slate-300">Master skills with AI-powered learning</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={isLogin ? 'login' : 'register'} onValueChange={(v) => {
              setIsLogin(v === 'login');
              setError(''); // Clear error when switching tabs
            }}>
              <TabsList className="grid w-full grid-cols-2 bg-slate-700">
                <TabsTrigger value="login" className="text-slate-300">Login</TabsTrigger>
                <TabsTrigger value="register" className="text-slate-300">Register</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-slate-300">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <Button 
                  onClick={() => handleLogin(formData.email, formData.password)}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  {loading ? 'Logging in...' : 'Login'}
                </Button>
              </TabsContent>
              
              <TabsContent value="register" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username" className="text-slate-300">Username</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-slate-300">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
                <Button 
                  onClick={() => handleRegister(formData.username, formData.email, formData.password)}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              </TabsContent>
            </Tabs>
            
            {error && (
              <Alert className="mt-4 bg-red-900/50 border-red-700">
                <AlertDescription className="text-red-300">{error}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  const Dashboard = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Welcome back, {currentUser?.username}!</h1>
            <p className="text-slate-300">Choose a domain to start your learning journey</p>
          </div>
          <Button
            onClick={() => {
              setCurrentUser(null);
              setCurrentView('login');
            }}
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Domains Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {domains.map((domain) => (
            <Card
              key={domain.id}
              className="bg-slate-800/50 backdrop-blur-lg border-slate-700 hover:bg-slate-700/50 transition-all cursor-pointer transform hover:scale-105"
              onClick={() => {
                setSelectedDomain(domain.id);
                setCurrentView('topics');
                loadTopics(domain.id);
              }}
            >
              <CardHeader className="text-center">
                <div className="mx-auto w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mb-3">
                  {domain.id === 'programming_languages' && <BookOpen className="w-6 h-6 text-white" />}
                  {domain.id === 'technologies' && <Brain className="w-6 h-6 text-white" />}
                  {domain.id === 'soft_skills' && <MessageCircle className="w-6 h-6 text-white" />}
                  {domain.id === 'aptitude' && <Target className="w-6 h-6 text-white" />}
                </div>
                <CardTitle className="text-white">{domain.name}</CardTitle>
                <CardDescription className="text-slate-300">{domain.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {domain.topics.slice(0, 3).map((topic) => (
                    <Badge key={topic} variant="secondary" className="bg-slate-700 text-slate-300">
                      {topic}
                    </Badge>
                  ))}
                  {domain.topics.length > 3 && (
                    <Badge variant="secondary" className="bg-slate-700 text-slate-300">
                      +{domain.topics.length - 3} more
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );

  const TopicsView = () => {
    const domainTopics = topics[selectedDomain] || {};
    const domainName = domains.find(d => d.id === selectedDomain)?.name || selectedDomain;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => setCurrentView('dashboard')}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <h1 className="text-4xl font-bold text-white">{domainName}</h1>
          </div>

          {/* Topics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(domainTopics).map(([topicId, topicData]) => (
              <Card
                key={topicId}
                className="bg-slate-800/50 backdrop-blur-lg border-slate-700 hover:bg-slate-700/50 transition-all"
              >
                <CardHeader>
                  <CardTitle className="text-white">{topicData.name}</CardTitle>
                  <div className="flex flex-wrap gap-2">
                    {topicData.difficulty.map((level) => (
                      <Badge
                        key={level}
                        variant={level === 'beginner' ? 'default' : level === 'intermediate' ? 'secondary' : 'destructive'}
                        className="text-xs"
                      >
                        {level}
                      </Badge>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => {
                        setSelectedTopic(topicId);
                        startQuiz(selectedDomain, topicId);
                      }}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Target className="w-4 h-4 mr-1" />
                      Quiz
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedTopic(topicId);
                        startFlashcards(selectedDomain, topicId);
                      }}
                      size="sm"
                      variant="outline"
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <BookOpen className="w-4 h-4 mr-1" />
                      Cards
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedTopic(topicId);
                        // Learning mode - could show explanations/tutorials
                        alert('Learning mode coming soon!');
                      }}
                      size="sm"
                      variant="outline"
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <Lightbulb className="w-4 h-4 mr-1" />
                      Learn
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedTopic(topicId);
                        startMockInterview(selectedDomain);
                      }}
                      size="sm"
                      variant="outline"
                      className="border-slate-600 text-slate-300 hover:bg-slate-700"
                    >
                      <MessageCircle className="w-4 h-4 mr-1" />
                      Interview
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const QuizView = () => {
    const currentQuestion = questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    if (!currentQuestion) return <div>Loading...</div>;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Quiz Mode</h1>
            <div className="text-slate-300">
              {currentQuestionIndex + 1} of {questions.length}
            </div>
          </div>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-slate-400">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="bg-slate-700" />
          </div>

          {/* Question */}
          <Card className="bg-slate-800/50 backdrop-blur-lg border-slate-700">
            <CardHeader>
              <CardTitle className="text-xl text-white">{currentQuestion.question}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {currentQuestion.options.map((option, index) => (
                <Button
                  key={index}
                  onClick={() => submitAnswer(option)}
                  variant="outline"
                  className="w-full text-left justify-start border-slate-600 text-slate-300 hover:bg-slate-700 h-auto p-4"
                >
                  {option}
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  };

  const FlashcardsView = () => {
    const currentCard = flashcards[currentFlashcardIndex];
    const progress = ((currentFlashcardIndex + 1) / flashcards.length) * 100;

    if (!currentCard) return <div>Loading...</div>;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Header */}
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-white">Flashcards</h1>
            <div className="text-slate-300">
              {currentFlashcardIndex + 1} of {flashcards.length}
            </div>
          </div>

          {/* Progress */}
          <Progress value={progress} className="bg-slate-700" />

          {/* Flashcard */}
          <Card className="bg-slate-800/50 backdrop-blur-lg border-slate-700 min-h-96">
            <CardContent className="flex items-center justify-center p-8">
              <div className="text-center space-y-6">
                <div className="text-xl text-white">
                  {showFlashcardAnswer ? currentCard.back : currentCard.front}
                </div>
                <Button
                  onClick={() => setShowFlashcardAnswer(!showFlashcardAnswer)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {showFlashcardAnswer ? 'Show Question' : 'Show Answer'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex justify-between">
            <Button
              onClick={() => {
                if (currentFlashcardIndex > 0) {
                  setCurrentFlashcardIndex(prev => prev - 1);
                  setShowFlashcardAnswer(false);
                }
              }}
              disabled={currentFlashcardIndex === 0}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Previous
            </Button>
            <Button
              onClick={() => {
                if (currentFlashcardIndex < flashcards.length - 1) {
                  setCurrentFlashcardIndex(prev => prev + 1);
                  setShowFlashcardAnswer(false);
                } else {
                  setCurrentView('topics');
                }
              }}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {currentFlashcardIndex === flashcards.length - 1 ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  const ResultsView = () => (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white">Quiz Complete!</h1>
          <p className="text-slate-300">Here's your detailed performance report</p>
        </div>

        {/* Score Card */}
        <Card className="bg-slate-800/50 backdrop-blur-lg border-slate-700">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl text-white">{results?.score_percentage}%</CardTitle>
            <CardDescription className="text-xl text-slate-300">Grade: {results?.grade}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold text-green-400">{results?.correct_answers}</div>
                <div className="text-sm text-slate-400">Correct</div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold text-red-400">
                  {results?.total_questions - results?.correct_answers}
                </div>
                <div className="text-sm text-slate-400">Incorrect</div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold text-blue-400">{results?.total_questions}</div>
                <div className="text-sm text-slate-400">Total</div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold text-purple-400">
                  {results?.time_analysis?.average_time_per_question}s
                </div>
                <div className="text-sm text-slate-400">Avg Time</div>
              </div>
            </div>

            {/* Strengths */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                Strengths
              </h3>
              <div className="space-y-2">
                {results?.strengths?.map((strength, index) => (
                  <div key={index} className="text-slate-300 flex items-center">
                    <div className="w-2 h-2 bg-green-400 rounded-full mr-3"></div>
                    {strength}
                  </div>
                ))}
              </div>
            </div>

            {/* Areas for Improvement */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <XCircle className="w-5 h-5 text-red-400 mr-2" />
                Areas for Improvement
              </h3>
              <div className="space-y-2">
                {results?.areas_for_improvement?.map((area, index) => (
                  <div key={index} className="text-slate-300 flex items-center">
                    <div className="w-2 h-2 bg-red-400 rounded-full mr-3"></div>
                    {area}
                  </div>
                ))}
              </div>
            </div>

            {/* Suggestions */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-white flex items-center">
                <Lightbulb className="w-5 h-5 text-yellow-400 mr-2" />
                Improvement Suggestions
              </h3>
              <div className="space-y-2">
                {results?.improvement_suggestions?.map((suggestion, index) => (
                  <div key={index} className="text-slate-300 flex items-center">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full mr-3"></div>
                    {suggestion}
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                onClick={() => setCurrentView('topics')}
                className="bg-blue-600 hover:bg-blue-700 flex-1"
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                Try Another Topic
              </Button>
              <Button
                onClick={() => startQuiz(selectedDomain, selectedTopic)}
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-700 flex-1"
              >
                Retake Quiz
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  // Load domains on app start
  useEffect(() => {
    if (currentUser && domains.length === 0) {
      loadDomains();
    }
  }, [currentUser]);

  // Render current view
  if (!currentUser) return <AuthView />;
  
  if (currentView === 'dashboard') return <Dashboard />;
  if (currentView === 'topics') return <TopicsView />;
  if (currentView === 'quiz') return <QuizView />;
  if (currentView === 'flashcards') return <FlashcardsView />;
  if (currentView === 'results') return <ResultsView />;
  
  return <Dashboard />;
}

export default App;