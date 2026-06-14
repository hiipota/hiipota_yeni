const fs = require('fs');
let wp = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

const bad1 = 'url = https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\\~\\;';
const bad2 = 'url = https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=~\\~\\;';

const good1 = 'url = \https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\\~\\;';
const good2 = 'url = \https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=\~\\~\\;';

wp = wp.split(bad1).join(good1);
wp = wp.split(bad2).join(good2);

fs.writeFileSync('src/components/WidgetModalPanels.tsx', wp, 'utf8');
console.log('REPAIRED');
