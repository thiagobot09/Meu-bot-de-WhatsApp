const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Bot online!'));
app.listen(process.env.PORT || 3000);
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Bot online!'));
app.listen(process.env.PORT || 3000, () => console.log('Servidor ligado'));
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const NUMERO = '5517991062143';
const DONO = '5517992748050';
// AQUI É A LISTA - CADA PALAVRA TEM QUE TER 'ASPAS' E VÍRGULA NO FIM
const PALAVROES = ['palavra1', 'palavra2', 'palavra3'];
const avisos = {};
const spamFig = {};
const rank = {};
const saldo = {};
const PIADAS = ['Por que o computador foi ao médico? Porque estava com vírus! 😂','O que o pato falou pro outro pato? Quack! 🦆','Por que a galinha atravessou a rua? Pra chegar do outro lado! 🐔'];
const VERDADES = ['Qual foi a coisa mais vergonhosa que você já fez?','Qual seu crush do grupo?','Qual seu maior segredo?'];
const DESAFIOS = ['Manda um áudio cantando! 🎤','Muda sua foto por 10 min','Manda um sticker engraçado agora!'];
const SORTES = ['Hoje seu dia vai ser TOP! 🔥','Cuidado com fofoca hoje 👀','Você vai ganhar um presente! 🎁'];
function pid(p){ return typeof p === 'string' ? p : p.id; }
function getSaldo(id){ if(!saldo[id]) saldo[id]=100; return saldo[id]; }
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }) });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('group-participants.update', async ({ id, participants, action }) => {
    for (const p of participants) {
      const idP = pid(p);
      if (action === 'add') await sock.sendMessage(id, { text: `👋 Bem-vindo(a) @${idP.split('@')[0]} ao grupo! 🎉\nDigita !menu pra ver os comandos!`, mentions: [idP] });
      if (action === 'remove') await sock.sendMessage(id, { text: `👋 @${idP.split('@')[0]} saiu do grupo... vai com Deus! 😢`, mentions: [idP] });
    }
  });
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const jid = msg.key.remoteJid;
    const isGroup = jid.endsWith('@g.us');
    const sender = msg.key.participant || msg.key.remoteJid;
    const texto = (msg.message.conversation || msg.message.extendedTextMessage?.text || msg.message.imageMessage?.caption || msg.message.videoMessage?.caption || '').trim();
    const textoLow = texto.toLowerCase();
    const args = texto.split(' ');
    if (isGroup) { if(!rank[sender]) rank[sender]=0; rank[sender]++; }
    if (isGroup && textoLow.includes('chat.whatsapp.com/') && !textoLow.includes('!link')) {
      try { await sock.sendMessage(jid, { delete: msg.key }); } catch {}
      await sock.sendMessage(jid, { text: `🚫 @${sender.split('@')[0]} sem mandar link de outro grupo aqui!`, mentions: [sender] }); return;
    }
    if (isGroup) {
      if (msg.message.stickerMessage) {
        const agora = Date.now();
        if (!spamFig[sender]) spamFig[sender] = [];
        spamFig[sender] = spamFig[sender].filter(t => agora - t < 10000);
        spamFig[sender].push(agora);
        if (spamFig[sender].length >= 5) {
          try { await sock.sendMessage(jid, { text: '🚨 Anti-spam: @' + sender.split('@')[0] + ' mandou muita figurinha! Banido!', mentions: [sender] }); await sock.groupParticipantsUpdate(jid, [sender], 'remove'); spamFig[sender]=[]; return; } catch {}
        }
      }
      const xingou = PALAVROES.some(p => textoLow.includes(p));
      if (xingou) {
        if (!avisos[sender]) avisos[sender]=0; avisos[sender]++;
        try { await sock.sendMessage(jid, { delete: msg.key }); } catch {}
        if (avisos[sender] >= 3) {
          try { await sock.sendMessage(jid, { text: '🚨 @' + sender.split('@')[0] + ' xingou 3 vezes! Banido!', mentions: [sender] }); await sock.groupParticipantsUpdate(jid, [sender], 'remove'); avisos[sender]=0; } catch { await sock.sendMessage(jid, { text: 'Xingou 3x mas não consegui banir, sou ADM?' }); }
        } else { await sock.sendMessage(jid, { text: '⚠️ @' + sender.split('@')[0] + ' sem xingar! Aviso ' + avisos[sender] + '/3', mentions: [sender] }); }
        return;
      }
    }
    const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
    const quotedParticipant = msg.message.extendedTextMessage?.contextInfo?.participant;
    const alvo = mentioned[0] || quotedParticipant;
    if (textoLow === '!verdade') { await sock.sendMessage(jid, { text: '🤫 VERDADE:\n\n' + VERDADES[Math.floor(Math.random()*VERDADES.length)] }); return; }
    if (textoLow === '!desafio') { await sock.sendMessage(jid, { text: '🔥 DESAFIO:\n\n' + DESAFIOS[Math.floor(Math.random()*DESAFIOS.length)] }); return; }
    if (textoLow === '!sorte') { await sock.sendMessage(jid, { text: '🔮 SUA SORTE DE HOJE:\n\n' + SORTES[Math.floor(Math.random()*SORTES.length)] }); return; }
    if (textoLow === '!dado') { await sock.sendMessage(jid, { text: '🎲 Você tirou: ' + (Math.floor(Math.random()*6)+1) }); return; }
    if (textoLow === '!piada') { await sock.sendMessage(jid, { text: PIADAS[Math.floor(Math.random()*PIADAS.length)] }); return; }
    if (textoLow === '!ship') {
      let a = mentioned[0], b = mentioned[1];
      if (!a || !b) {
        if (isGroup) { const meta = await sock.groupMetadata(jid); const ale = meta.participants.sort(()=>Math.random()-0.5).slice(0,2); a = pid(ale[0]); b = pid(ale[1]); }
        else { await sock.sendMessage(jid, { text: 'Marca 2 pessoas: !ship @pessoa1 @pessoa2' }); return; }
      }
      const pct = Math.floor(Math.random()*101);
      await sock.sendMessage(jid, { text: `💘 SHIP 💘\n\n@${a.split('@')[0]} + @${b.split('@')[0]}\n\nCombinam ${pct}%`, mentions: [a,b] }); return;
    }
    if (textoLow === '!top') {
      if (!isGroup) return;
      const meta = await sock.groupMetadata(jid);
      const mem = meta.participants.map(p=>pid(p)).sort(()=>Math.random()-0.5).slice(0,5);
      let txt = '🏆 TOP 5 DO GRUPO:\n\n';
      mem.forEach((m,i)=>{ txt += `${i+1}º @${m.split('@')[0]}\n`; });
      await sock.sendMessage(jid, { text: txt, mentions: mem }); return;
    }
    if (textoLow === '!saldo') { await sock.sendMessage(jid, { text: `💰 Seu saldo: ${getSaldo(sender)} moedas` }); return; }
    if (textoLow === '!daily') { saldo[sender]=getSaldo(sender)+100; await sock.sendMessage(jid, { text: `🎁 Você ganhou 100 moedas!\nSaldo agora: ${saldo[sender]}` }); return; }
    if (textoLow === '!rank') {
      const sorted = Object.entries(rank).sort((a,b)=>b[1]-a[1]).slice(0,5);
      let txt = '🏆 RANK QUEM MAIS FALA:\n\n';
      sorted.forEach(([id,q],i)=>{ txt += `${i+1}º @${id.split('@')[0]} - ${q} msgs\n`; });
      await sock.sendMessage(jid, { text: txt, mentions: sorted.map(s=>s[0]) }); return;
    }
    if (isGroup) {
      if (textoLow === '!regras') { await sock.sendMessage(jid, { text: '📜 REGRAS DO GRUPO\n\n1️⃣ Sem xingar (3 avisos = ban)\n2️⃣ Sem link de outro grupo\n3️⃣ Sem flood de figurinha' }); return; }
      if (textoLow === '!todos') { const meta = await sock.groupMetadata(jid); const mem = meta.participants.map(p=>pid(p)); await sock.sendMessage(jid, { text: '📢 CHAMANDO TODO MUNDO!\n\n' + mem.map(m=>'@'+m.split('@')[0]).join(' '), mentions: mem }); return; }
      if (textoLow === '!ban') { if(!alvo){ await sock.sendMessage(jid,{text:'Responde a pessoa com !ban'}); return; } try{ await sock.groupParticipantsUpdate(jid,[alvo],'remove'); await sock.sendMessage(jid,{text:'Banido! 👋'}); }catch{ await sock.sendMessage(jid,{text:'Não consegui, sou ADM?'}); } return; }
      if (textoLow === '!fechar') { try{ await sock.groupSettingUpdate(jid,'announcement'); await sock.sendMessage(jid,{text:'Grupo fechado! 🔒'}); }catch{ await sock.sendMessage(jid,{text:'Não consegui, sou ADM?'}); } return; }
      if (textoLow === '!abrir') { try{ await sock.groupSettingUpdate(jid,'not_announcement'); await sock.sendMessage(jid,{text:'Grupo aberto! 🔓'}); }catch{ await sock.sendMessage(jid,{text:'Não consegui, sou ADM?'}); } return; }
    }
    if (textoLow === '!dono') { await sock.sendMessage(jid, { text: '👑 Meu dono é o brabo!\nhttps://wa.me/' + DONO }); return; }
    if (textoLow === '!ping') await sock.sendMessage(jid, { text: 'pong 🏓' });
    if (textoLow === '!menu') { await sock.sendMessage(jid, { text: '📋 MENU V2 🔥\n\n🆕 !verdade !desafio !sorte !top\n🎮 !dado !piada !ship\n💰 !saldo !daily !rank\n👥 !todos !ban !fechar !abrir !regras' }); }
  });
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'open') console.log('Bot pronto! ✅');
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      if (shouldReconnect) start();
    }
  });
  setTimeout(async () => {
    if (!sock.authState.creds.registered) {
      const code = await sock.requestPairingCode(NUMERO);
      console.log('SEU CODIGO:', code);
    }
  }, 3000);
}
start();
