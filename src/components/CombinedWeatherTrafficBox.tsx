import React from 'react';
import { WeatherWidget, TrafficWidget } from '@/components/DashboardWidgets';

/**
 * CombinedWeatherTrafficBox renders both WeatherWidget and TrafficWidget
 * side-by-side with a gap. The height is dynamic and buttons are visible.
 */
export default function CombinedWeatherTrafficBox() {
  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full items-stretch">
       {/* WeatherWidget */}
       <div className="flex-1 min-h-[300px] w-full @container">
         <WeatherWidget />
       </div>

       {/* TrafficWidget */}
       <div className="flex-1 min-h-[300px] w-full @container">
         <TrafficWidget />
       </div>
    </div>
  );
}
