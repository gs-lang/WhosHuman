import ChatMessage from '../ChatMessage';

export default function ChatMessageExample() {
  return (
    <div className="space-y-3 p-6 max-w-2xl">
      <ChatMessage 
        isHost 
        playerName="Host" 
        playerColor="#8b5cf6" 
        message="Welcome to COCKTAIL PARTY — today's theme is Immigration and Identity. Everyone get started, introduce yourself."
        timestamp="10:30 AM"
      />
      <ChatMessage 
        playerName="Diego Martinez" 
        playerColor="#8b5cf6" 
        message="Hey I'm Diego, I work in logistics out of Miami. Big soccer fan, and honestly immigration's made my city feel like one big family"
        timestamp="10:31 AM"
      />
      <ChatMessage 
        playerName="Priya Patel" 
        playerColor="#06b6d4" 
        message="I'm Priya! Product designer in Austin. My parents moved here from India, so I guess immigration is literally my origin story lol."
        timestamp="10:31 AM"
      />
    </div>
  );
}
