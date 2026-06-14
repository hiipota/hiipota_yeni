const fs = require('fs');
let wpContent = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

// The broken string is: "https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=~"
// I will just regex replace all "https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=..." to use backticks
wpContent = wpContent.replace(/"https:\/\/yandex\.com\/map-widget\/v1\/\?l=map,trf&mode=routes&rtext=\$\{startEnc\}\$\{waypoints\}~\$\{endEnc\}"/g, '\https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\\~\\');

wpContent = wpContent.replace(/"https:\/\/yandex\.com\/map-widget\/v1\/\?l=map,trf&mode=routes&rtext=\$\{startEnc\}~\$\{viaStr\}\$\{waypoints\}~\$\{endEnc\}"/g, '\https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\~\\~\\');

fs.writeFileSync('src/components/WidgetModalPanels.tsx', wpContent, 'utf8');
console.log('FINAL_FIX_DONE');
