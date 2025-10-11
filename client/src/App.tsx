import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WebSocketProvider } from "@/contexts/WebSocketContext";
import ConsentDialog from "@/components/ConsentDialog";
import HomeConnected from "@/pages/HomeConnected";
import GameConnected from "@/pages/GameConnected";
import VoteConnected from "@/pages/VoteConnected";
import ResultsConnected from "@/pages/ResultsConnected";
import FeedbackAdmin from "@/pages/FeedbackAdmin";
import BetaTesterAdmin from "@/pages/BetaTesterAdmin";
import Stats from "@/pages/Stats";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomeConnected} />
      <Route path="/game/:id" component={GameConnected} />
      <Route path="/vote/:id" component={VoteConnected} />
      <Route path="/results/:id" component={ResultsConnected} />
      <Route path="/stats" component={Stats} />
      <Route path="/feedback" component={FeedbackAdmin} />
      <Route path="/beta-testers" component={BetaTesterAdmin} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WebSocketProvider>
          <Toaster />
          <ConsentDialog />
          <Router />
        </WebSocketProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
