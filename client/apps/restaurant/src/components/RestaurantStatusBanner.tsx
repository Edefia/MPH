import React, { useEffect, useState } from 'react';
import { useRestaurantStatus } from '../hooks/useRestaurantStatus';
import { Lock, Clock, Coffee } from 'lucide-react';
import moment from 'moment';

export const RestaurantStatusBanner: React.FC = () => {
  const {
    isOpen,
    operatingStatus,
    nextChangeAt,
    pauseReason,
    openingMessage,
    closingMessage,
    isLoading
  } = useRestaurantStatus();

  const [countdown, setCountdown] = useState<string>('');

  useEffect(() => {
    if (!nextChangeAt) return;
    
    // Only run timer if we are in opening_soon or paused status
    if (operatingStatus !== 'opening_soon' && operatingStatus !== 'paused') return;

    const interval = setInterval(() => {
      const now = moment();
      const target = moment(nextChangeAt);
      const diff = target.diff(now);
      
      if (diff <= 0) {
        setCountdown('00:00');
        clearInterval(interval);
      } else {
        const duration = moment.duration(diff);
        const mins = String(duration.minutes()).padStart(2, '0');
        const secs = String(duration.seconds()).padStart(2, '0');
        // If it's more than an hour, show hours too
        if (duration.hours() > 0) {
          const hrs = String(Math.floor(duration.asHours())).padStart(2, '0');
          setCountdown(`${hrs}:${mins}:${secs}`);
        } else {
          setCountdown(`${mins}:${secs}`);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [nextChangeAt, operatingStatus]);

  if (isLoading || isOpen) return null;

  if (operatingStatus === 'closed') {
    return (
      <div className="w-full bg-red-900 text-white p-4 flex flex-col items-center justify-center text-center shadow-md relative z-50">
        <div className="flex items-center gap-2 mb-1">
          <Lock size={24} />
          <h2 className="text-xl font-bold uppercase tracking-wider">We're Currently Closed</h2>
        </div>
        <p className="text-sm md:text-base opacity-90">
          {closingMessage || 'Kitchen is closed for new orders.'}
        </p>
        {nextChangeAt && (
          <p className="text-sm font-medium mt-1">
            We reopen {moment(nextChangeAt).calendar(null, {
              sameDay: '[today at] HH:mm',
              nextDay: '[tomorrow at] HH:mm',
              nextWeek: 'dddd [at] HH:mm',
              sameElse: 'MMMM Do [at] HH:mm'
            })}
          </p>
        )}
      </div>
    );
  }

  if (operatingStatus === 'opening_soon') {
    return (
      <div className="w-full bg-amber-600 text-white p-4 flex flex-col items-center justify-center text-center shadow-md relative z-50">
        <div className="flex items-center gap-2 mb-1">
          <Clock size={24} />
          <h2 className="text-xl font-bold uppercase tracking-wider">Opening Soon</h2>
        </div>
        <p className="text-lg font-bold">
          Opens in {countdown || '...'}
        </p>
      </div>
    );
  }

  if (operatingStatus === 'paused') {
    return (
      <div className="w-full bg-orange-500 text-white p-4 flex flex-col items-center justify-center text-center shadow-md relative z-50">
        <div className="flex items-center gap-2 mb-1">
          <Coffee size={24} />
          <h2 className="text-xl font-bold uppercase tracking-wider">We're taking a short break 🍳</h2>
        </div>
        {pauseReason && (
          <p className="text-sm md:text-base opacity-90 mb-1">
            {pauseReason}
          </p>
        )}
        {nextChangeAt && (
          <p className="text-lg font-bold">
            Resumes automatically in {countdown || '...'}
          </p>
        )}
      </div>
    );
  }

  return null;
};
