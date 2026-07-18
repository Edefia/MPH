import { useEffect, useState } from 'react';
import { useRestaurantStatus } from '../hooks/useRestaurantStatus';
import { Lock, Clock, Coffee } from 'lucide-react';
import './RestaurantStatusBanner.css';

function formatReopen(nextChangeAt: Date | string) {
  const target = new Date(nextChangeAt);
  const now = new Date();
  const sameDay = target.toDateString() === now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow = target.toDateString() === tomorrow.toDateString();
  const time = target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  if (sameDay) return `today at ${time}`;
  if (isTomorrow) return `tomorrow at ${time}`;
  return `${target.toLocaleDateString([], { weekday: 'long' })} at ${time}`;
}

function formatCountdown(target: Date | string) {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return '00:00';

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mins = String(minutes).padStart(2, '0');
  const secs = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mins}:${secs}`;
  }
  return `${mins}:${secs}`;
}

export const RestaurantStatusBanner = () => {
  const {
    isOpen,
    operatingStatus,
    nextChangeAt,
    pauseReason,
    closingMessage,
    isLoading,
  } = useRestaurantStatus();

  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    if (!nextChangeAt) return;
    if (operatingStatus !== 'opening_soon' && operatingStatus !== 'paused') return;

    const update = () => setCountdown(formatCountdown(nextChangeAt));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [nextChangeAt, operatingStatus]);

  if (isLoading || isOpen) return null;

  if (operatingStatus === 'closed') {
    return (
      <div className="restaurant-status restaurant-status--closed" role="status">
        <div className="restaurant-status__content">
          <span className="restaurant-status__icon"><Lock size={15} /></span>
          <strong className="restaurant-status__title">Kitchen currently closed</strong>
          <span className="restaurant-status__separator" aria-hidden="true" />
          <span className="restaurant-status__message">
            {closingMessage || 'We are not accepting new orders at this time.'}
          </span>
        </div>
        {nextChangeAt && (
          <span className="restaurant-status__time">Orders resume {formatReopen(nextChangeAt)}</span>
        )}
      </div>
    );
  }

  if (operatingStatus === 'opening_soon') {
    return (
      <div className="restaurant-status restaurant-status--opening" role="status">
        <div className="restaurant-status__content">
          <span className="restaurant-status__icon"><Clock size={15} /></span>
          <strong className="restaurant-status__title">Opening shortly</strong>
          <span className="restaurant-status__separator" aria-hidden="true" />
          <span className="restaurant-status__message">Online ordering will be available soon.</span>
        </div>
        <span className="restaurant-status__time">Accepting orders in {countdown || '—'}</span>
      </div>
    );
  }

  if (operatingStatus === 'paused') {
    return (
      <div className="restaurant-status restaurant-status--paused" role="status">
        <div className="restaurant-status__content">
          <span className="restaurant-status__icon"><Coffee size={15} /></span>
          <strong className="restaurant-status__title">Ordering temporarily paused</strong>
          {pauseReason && (
            <>
              <span className="restaurant-status__separator" aria-hidden="true" />
              <span className="restaurant-status__message">{pauseReason}</span>
            </>
          )}
        </div>
        {nextChangeAt && (
          <span className="restaurant-status__time">Resumes in {countdown || '—'}</span>
        )}
      </div>
    );
  }

  return null;
};
