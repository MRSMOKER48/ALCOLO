const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const PASSWORD = "ALCOLO17";
const AUDIO_FILE = path.join(__dirname, "ALCOLO.mp3");

const users = {};

app.use(express.json());

function getUserId(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.socket.remoteAddress;
}

app.get("/", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ALCOLO</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{height:100vh;background:#020202;color:white;font-family:Arial,Helvetica,sans-serif;overflow:hidden;display:flex;align-items:center;justify-content:center}
body:before{content:"";position:fixed;inset:0;background:url("https://grainy-gradients.vercel.app/noise.svg");opacity:.22;pointer-events:none;z-index:10}
.scan{position:fixed;inset:0;background:repeating-linear-gradient(to bottom,rgba(255,255,255,.035) 0px,rgba(255,255,255,.035) 1px,transparent 3px,transparent 6px);pointer-events:none;z-index:9}
.orb{position:fixed;width:430px;height:430px;border-radius:50%;background:radial-gradient(circle,rgba(180,0,0,.55),transparent 70%);filter:blur(40px);animation:move 8s infinite alternate ease-in-out}
@keyframes move{from{left:-130px;top:5%}to{left:55%;top:45%}}
.card{width:90%;max-width:440px;text-align:center;padding:42px 26px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.15);backdrop-filter:blur(16px);box-shadow:0 0 70px rgba(140,0,0,.38);position:relative;z-index:2;animation:appear .9s ease}
@keyframes appear{from{opacity:0;transform:translateY(25px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}
.small{font-size:11px;letter-spacing:4px;opacity:.65}
h1{font-size:50px;letter-spacing:10px;margin:12px 0;text-shadow:0 0 22px #b00000;animation:flicker 2.6s infinite}
@keyframes flicker{0%,91%,95%,100%{opacity:1}92%{opacity:.45}94%{opacity:.8}}
p{opacity:.73;font-size:14px;margin:12px 0}
input{width:100%;padding:16px;margin-top:18px;background:#050505;color:white;border:1px solid rgba(255,255,255,.22);outline:none;text-align:center;letter-spacing:3px;font-weight:bold}
input:focus{border-color:#9b0000;box-shadow:0 0 20px rgba(180,0,0,.5)}
button{width:100%;padding:16px;margin-top:18px;border:0;background:#7a0000;color:white;font-weight:bold;letter-spacing:3px;cursor:pointer;transition:.25s}
button:hover{background:#b00000;transform:scale(1.02)}
button:disabled{opacity:.45;cursor:not-allowed}
.hidden{display:none}
#error{margin-top:12px;color:#ff3b3b}
.circle{width:135px;height:135px;border-radius:50%;margin:25px auto;border:1px solid rgba(255,255,255,.17);display:flex;align-items:center;justify-content:center;box-shadow:0 0 45px rgba(180,0,0,.45);animation:pulse 2s infinite}
@keyframes pulse{0%{transform:scale(1);box-shadow:0 0 20px rgba(180,0,0,.3)}50%{transform:scale(1.05);box-shadow:0 0 65px rgba(180,0,0,.7)}100%{transform:scale(1);box-shadow:0 0 20px rgba(180,0,0,.3)}}
.visualizer{height:85px;display:flex;justify-content:center;align-items:center;gap:6px;margin:20px 0}
.visualizer span{width:5px;height:18px;background:#b80000;box-shadow:0 0 14px #8b0000;animation:sound .8s infinite ease-in-out}
.visualizer span:nth-child(2){animation-delay:.1s}.visualizer span:nth-child(3){animation-delay:.2s}.visualizer span:nth-child(4){animation-delay:.3s}.visualizer span:nth-child(5){animation-delay:.4s}.visualizer span:nth-child(6){animation-delay:.2s}.visualizer span:nth-child(7){animation-delay:.35s}
@keyframes sound{0%,100%{height:18px;opacity:.45}50%{height:75px;opacity:1}}
audio{display:none}
</style>
</head>
<body>

<div class="orb"></div>
<div class="scan"></div>

<div class="card" id="access">
  <div class="small">PRIVATE PRE-RELEASE</div>
  <h1>ALCOLO</h1>
  <p>one listen only — no replay</p>
  <input id="code" placeholder="ENTER ACCESS CODE">
  <button onclick="unlock()">UNLOCK</button>
  <p>Once you press play, this access dies forever.</p>
  <div id="error"></div>
</div>

<div class="card hidden" id="player">
  <div class="small" style="color:#ff3030;opacity:1">ACCESS GRANTED</div>
  <h1>LISTEN</h1>
  <p>do not refresh. do not leave.</p>
  <div class="circle">29/05</div>
  <div class="visualizer">
    <span></span><span></span><span></span><span></span>
    <span></span><span></span><span></span>
  </div>
  <button id="playBtn" onclick="playSong()">PLAY ALCOLO</button>
  <p id="status">Your only listen is waiting.</p>
  <audio id="audio" preload="none"></audio>
</div>

<div class="card hidden" id="closed">
  <div class="small" style="color:#ff3030;opacity:1">ACCESS CLOSED</div>
  <h1>NO REPLAY</h1>
  <p>Your private listen has already been used.</p>
</div>

<script>
async function unlock(){
  const code = document.getElementById("code").value.trim();
  const res = await fetch("/unlock",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({code})
  });

  const data = await res.json();

  if(!data.ok){
    document.getElementById("access").classList.add("hidden");
    document.getElementById("closed").classList.remove("hidden");
    return;
  }

  document.getElementById("access").classList.add("hidden");
  document.getElementById("player").classList.remove("hidden");
}

async function playSong(){
  const audio = document.getElementById("audio");
  const btn = document.getElementById("playBtn");
  const status = document.getElementById("status");

  const res = await fetch("/start", { method:"POST" });
  const data = await res.json();

  if(!data.ok){
    document.getElementById("player").classList.add("hidden");
    document.getElementById("closed").classList.remove("hidden");
    return;
  }

  audio.src = "/stream?t=" + Date.now();
  audio.volume = 1;

  btn.disabled = true;
  btn.innerText = "PLAYING...";
  status.innerText = "ALCOLO is playing. This moment will not repeat.";

  try{
    await audio.play();
  }catch(err){
    status.innerText = "Click play again.";
    btn.disabled = false;
    btn.innerText = "PLAY ALCOLO";
  }
}

document.getElementById("audio").addEventListener("ended", async ()=>{
  await fetch("/played", { method:"POST" });
  document.getElementById("player").classList.add("hidden");
  document.getElementById("closed").classList.remove("hidden");
});

document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("keydown", e => {
  if(e.key==="F12" || (e.ctrlKey && e.shiftKey && ["I","J","C"].includes(e.key)) || (e.ctrlKey && e.key==="U")){
    e.preventDefault();
  }
});
</script>

</body>
</html>
`);
});

app.post("/unlock", (req, res) => {
  const id = getUserId(req);
  const code = String(req.body.code || "").trim();

  if (code !== PASSWORD) return res.status(403).json({ ok:false });

  if (users[id]?.played) return res.status(403).json({ ok:false });

  users[id] = users[id] || {};
  users[id].unlocked = true;
  users[id].started = false;
  users[id].played = false;

  res.json({ ok:true });
});

app.post("/start", (req, res) => {
  const id = getUserId(req);

  if (!users[id]?.unlocked || users[id]?.played) {
    return res.status(403).json({ ok:false });
  }

  users[id].started = true;
  users[id].played = true;

  res.json({ ok:true });
});

app.get("/stream", (req, res) => {
  const id = getUserId(req);

  if (!users[id]?.started) return res.status(403).send("ACCESS DENIED");

  if (!fs.existsSync(AUDIO_FILE)) {
    return res.status(404).send("ALCOLO.mp3 not found");
  }

  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(AUDIO_FILE);
});

app.post("/played", (req, res) => {
  const id = getUserId(req);
  if (users[id]) users[id].played = true;
  res.json({ ok:true });
});

app.listen(PORT, () => {
  console.log("ALCOLO running on http://localhost:" + PORT);
});
