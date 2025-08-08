import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Brain, Activity, Clock, Target, BarChart3, Shield } from "lucide-react";
import { useLocation } from "wouter";

export default function Landing() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Cognitive Check</h1>
          </div>
          <Button 
            onClick={() => window.location.href = '/api/login'} 
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="button-login"
          >
            Sign In
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Professional Cognitive Testing Suite
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Track your cognitive performance with scientifically validated assessments. 
            Monitor reaction time, working memory, attention, and more.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {[
            { icon: Clock, title: "Reaction Time", desc: "Visual response speed assessment" },
            { icon: Brain, title: "Working Memory", desc: "2-Back task for cognitive flexibility" },
            { icon: Target, title: "Attention", desc: "Stroop test for selective attention" },
            { icon: Activity, title: "Memory Span", desc: "Digit span for memory capacity" }
          ].map((test, i) => (
            <Card key={i} className="text-center">
              <CardContent className="p-6">
                <test.icon className="w-12 h-12 mx-auto mb-4 text-blue-600" />
                <h3 className="font-semibold mb-2">{test.title}</h3>
                <p className="text-sm text-gray-600">{test.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="text-center">
            <Shield className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h3 className="text-xl font-semibold mb-2">Secure & Private</h3>
            <p className="text-gray-600">Your data is encrypted and stored securely. Complete privacy guaranteed.</p>
          </div>
          <div className="text-center">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h3 className="text-xl font-semibold mb-2">Track Progress</h3>
            <p className="text-gray-600">Visualize your cognitive performance over time with detailed analytics.</p>
          </div>
          <div className="text-center">
            <Brain className="w-16 h-16 mx-auto mb-4 text-blue-600" />
            <h3 className="text-xl font-semibold mb-2">Evidence-Based</h3>
            <p className="text-gray-600">Tests based on established neuropsychological assessment protocols.</p>
          </div>
        </div>

        <div className="text-center space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              size="lg" 
              onClick={() => navigate('/tests')}
              variant="outline"
              className="px-8 py-3 text-lg"
              data-testid="button-try-tests"
            >
              Try Tests Now
            </Button>
            <Button 
              size="lg" 
              onClick={() => window.location.href = '/api/login'}
              className="bg-blue-600 hover:bg-blue-700 px-8 py-3 text-lg"
              data-testid="button-get-started"
            >
              Sign In & Save Results
            </Button>
          </div>
          <p className="text-sm text-gray-500">Try tests without signing up • Sign in to save your progress</p>
        </div>
      </main>

      <footer className="border-t bg-white/80 backdrop-blur mt-16">
        <div className="max-w-6xl mx-auto px-4 py-8 text-center text-sm text-gray-500">
          <p>
            This tool is for personal cognitive tracking and research. It is not a medical device. 
            If you have concerns about cognitive changes, consult with a healthcare professional.
          </p>
        </div>
      </footer>
    </div>
  );
}