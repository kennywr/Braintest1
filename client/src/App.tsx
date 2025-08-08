import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import CognitiveTestApp from "@/components/cognitive-tests";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <CognitiveTestApp />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
