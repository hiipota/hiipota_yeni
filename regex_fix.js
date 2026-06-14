const fs = require('fs');
let wp = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

wp = wp.replace(/url = https:\/\/yandex\.com\/map-widget\/v1\/\?l=map,trf&mode=routes&rtext=\\~\\;/g, 'url = \https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\\~\\;');

wp = wp.replace(/url = https:\/\/yandex\.com\/map-widget\/v1\/\?l=map,trf&mode=routes&rtext=~\\~\\;/g, 'url = \https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\~\\~\\;');

fs.writeFileSync('src/components/WidgetModalPanels.tsx', wp, 'utf8');
