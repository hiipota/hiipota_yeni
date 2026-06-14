const https = require('https');
const start = encodeURIComponent('Şile, Istanbul');
const end = encodeURIComponent('Kadıköy, Feneryolu, Istanbul');
https.get('https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=' + start + '~' + end, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    const titleMatch = data.match(/<title>(.*?)<\/title>/);
    console.log(titleMatch ? titleMatch[1] : 'No title');
  });
});
