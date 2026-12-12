const express = require('express');
const https = require('https');
const fs = require('fs');
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const API_KEY = "AQ.Ab8RN6I1Z5hdaEpz6dEAGUwnr3HZXNx4waSwvO_8xd98r7l0kA"; 
const ADMIN_PASS = "admin123";
const SETTINGS_FILE = './settings.json';

let defaultSettings = {
  appActive: true,
  announcement: "خوش آمدید! Zahoor Kaloshvi AI میں آپ کا خیر مقدم ہے۔",
  dailyLimit: 20,
  totalChats: 0
};

function loadSettings() {
  if (fs.existsSync(SETTINGS_FILE)) {
    return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
  }
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(defaultSettings, null, 2));
  return defaultSettings;
}

function saveSettingsToFile(data) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(data, null, 2));
}

let settings = loadSettings();

app.get('/status', (req, res) => {
  res.json({
    appActive: settings.appActive,
    announcement: settings.announcement,
    dailyLimit: settings.dailyLimit
  });
});

app.post('/chat', (req, res) => {
  if (!settings.appActive) {
    return res.json({ reply: "ایڈمن کی طرف سے ایپ عارضی طور پر بند ہے۔" });
  }
  settings.totalChats++;
  saveSettingsToFile(settings);
  const userMessage = req.body.message;

  const postData = JSON.stringify({
    systemInstruction: {
      parts: [{ text: "Your name is Zahoor Kaloshvi AI. Answer politely and helpfully in Urdu or English matching the user's language." }]
    },
    contents: [{ parts: [{ text: userMessage }] }]
  });

  const options = {
    hostname: 'generativelanguage.' + 'googleapis.com',
    path: '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + API_KEY,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  const apiReq = https.request(options, (apiRes) => {
    let rawData = '';
    apiRes.on('data', (chunk) => { rawData += chunk; });
    apiRes.on('end', () => {
      try {
        const data = JSON.parse(rawData);
        if (data.error) {
          return res.json({ reply: "Google Error: " + data.error.message });
        }
        const aiReply = data.candidates?.[0]?.content?.parts?.[0]?.text || "معذرت، جواب نہیں مل سکا۔";
        res.json({ reply: aiReply });
      } catch (e) {
        res.json({ reply: "جواب پڑھنے میں خرابی ہوئی۔" });
      }
    });
  });

  apiReq.on('error', (err) => {
    res.json({ reply: "Connection Error: " + err.message });
  });

  apiReq.write(postData);
  apiReq.end();
});

app.post('/admin/update', (req, res) => {
  if (req.body.password !== ADMIN_PASS) {
    return res.status(403).json({ success: false, message: "غلط پاس ورڈ!" });
  }
  settings.appActive = req.body.appActive;
  settings.announcement = req.body.announcement;
  settings.dailyLimit = parseInt(req.body.dailyLimit) || 20;
  saveSettingsToFile(settings);
  res.json({ success: true, settings });
});

app.get('/admin/stats', (req, res) => {
  res.json(settings);
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Zahoor Kaloshvi AI سرور چل رہا ہے: http://localhost:process.env.PORT || 3000');
});
