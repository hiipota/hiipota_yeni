const https = require('https');
https.get('https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=41.1744,29.6131~40.9856,29.0435', (res) => {
  console.log('Status:', res.statusCode);
  console.log('Location:', res.headers.location);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Response snippet:', data.substring(0, 200)));
});
