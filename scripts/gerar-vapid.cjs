const webpush = require("web-push");
const chaves = webpush.generateVAPIDKeys();

console.log("Adicione estas variáveis às Environment Variables da Vercel:");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${chaves.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${chaves.privateKey}`);
console.log("VAPID_SUBJECT=mailto:seu-email@seudominio.com");

