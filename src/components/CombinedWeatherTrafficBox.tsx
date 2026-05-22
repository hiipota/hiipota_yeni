import React from 'react';
import * as Widgets from '@/components/DashboardWidgets';

/**
 * CombinedWeatherTrafficBox renders both WeatherWidget and TrafficWidget
 * side-by-side with a gap. The height is dynamic and buttons are visible.
 */
export default function CombinedWeatherTrafficBox() {
  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full items-stretch">
       {/* WeatherWidget */}
       <div className="flex-1 min-h-[300px] w-full">
         {Widgets.WeatherWidget && <Widgets.WeatherWidget />}
       </div>

       {/* TrafficWidget */}
       <div className="flex-1 min-h-[300px] w-full">
         {Widgets.TrafficWidget && <Widgets.TrafficWidget />}
       </div>
    </div>
  );
}
