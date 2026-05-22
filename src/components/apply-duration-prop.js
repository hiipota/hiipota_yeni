const fs = require('fs');

const path = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/DashboardWidgets.tsx';

if (fs.existsSync(path)) {
  let content = fs.readFileSync(path, 'utf8');

  // Replace regardless of spacing and line endings
  const pattern = /<TrafficRouteMap\s+coordinates=\{routeDetails\.coordinates\}\s+startLoc=\{routeDetails\.coordinates\[0\]\}\s+endLoc=\{routeDetails\.coordinates\[routeDetails\.coordinates\.length\s*-\s*1\]\}\s+trafficPercentage=\{data\?\.percentage\s*\|\|\s*35\}\s*\/>/g;
  
  if (content.match(pattern)) {
    content = content.replace(pattern, `<TrafficRouteMap 
                           coordinates={routeDetails.coordinates}
                           startLoc={routeDetails.coordinates[0]}
                           endLoc={routeDetails.coordinates[routeDetails.coordinates.length - 1]}
                           trafficPercentage={data?.percentage || 35}
                           duration={routeDetails.duration}
                         />`);
    fs.writeFileSync(path, content, 'utf8');
    console.log('Successfully replaced TrafficRouteMap invocation with regex!');
  } else {
    // Try a looser match
    const simplerPattern = /<TrafficRouteMap[^>]*\/>/g;
    console.log('Regex did not match exactly, searching for looser tags...');
    let replaced = false;
    content = content.replace(simplerPattern, (match) => {
      if (match.includes('coordinates={routeDetails.coordinates}') && !match.includes('duration=')) {
        replaced = true;
        return match.replace('/>', '  duration={routeDetails.duration}\n                         />');
      }
      return match;
    });
    if (replaced) {
      fs.writeFileSync(path, content, 'utf8');
      console.log('Successfully replaced TrafficRouteMap with looser tag search!');
    } else {
      console.log('Looser search did not find matching tag without duration prop');
    }
  }
} else {
  console.log('DashboardWidgets.tsx does not exist');
}
