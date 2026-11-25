import ScoutAvatar from './ScoutAvatar';

export default function LoadingIndicator() {
  return (
    <div className="scout-loading">
      <ScoutAvatar className="scout-avatar-tiny" />
      <div>
        <strong>Scout</strong>
        <div className="scout-loading-status">
          <span className="scout-spinner" />
          Searching documentation…
        </div>
        <div className="scout-skeleton scout-skeleton-long" />
        <div className="scout-skeleton scout-skeleton-medium" />
        <div className="scout-skeleton scout-skeleton-short" />
      </div>
    </div>
  );
}
