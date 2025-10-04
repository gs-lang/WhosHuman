import PlayerListItem from '../PlayerListItem';

export default function PlayerListItemExample() {
  return (
    <div className="space-y-2 p-6 max-w-xs">
      <PlayerListItem name="Diego Martinez" color="#8b5cf6" status="active" isCurrentPlayer />
      <PlayerListItem name="Priya Patel" color="#06b6d4" status="voted" />
      <PlayerListItem name="Sam Wilson" color="#f59e0b" status="active" />
      <PlayerListItem name="Alex Chen" color="#ef4444" status="eliminated" />
    </div>
  );
}
