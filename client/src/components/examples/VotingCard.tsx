import { useState } from 'react';
import VotingCard from '../VotingCard';

export default function VotingCardExample() {
  const [selected, setSelected] = useState<string | null>("Priya Patel");

  const players = [
    { name: "Diego Martinez", color: "#8b5cf6" },
    { name: "Priya Patel", color: "#06b6d4" },
    { name: "Sam Wilson", color: "#f59e0b" },
    { name: "Alex Chen", color: "#ef4444" },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
      {players.map((player) => (
        <VotingCard
          key={player.name}
          name={player.name}
          color={player.color}
          isSelected={selected === player.name}
          onSelect={setSelected}
        />
      ))}
    </div>
  );
}
