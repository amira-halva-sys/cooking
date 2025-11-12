const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const cors = require('cors')
const { v4: uuidv4 } = require('uuid')

const PORT = process.env.PORT || 4000
const UPLOAD_DIR = path.join(__dirname, 'uploads')
const META_FILE = path.join(__dirname, 'videos.json')

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })
if (!fs.existsSync(META_FILE)) fs.writeFileSync(META_FILE, '[]')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${uuidv4()}${ext}`)
  }
})
const upload = multer({ storage })

const app = express()
app.use(cors())
app.use(express.json())

// chat persistence
const CHAT_FILE = path.join(__dirname, 'chat.json')
if (!fs.existsSync(CHAT_FILE)) fs.writeFileSync(CHAT_FILE, '[]')

const BANS_FILE = path.join(__dirname, 'bans.json')
if (!fs.existsSync(BANS_FILE)) fs.writeFileSync(BANS_FILE, '[]')

function readBans(){
  try{ return JSON.parse(fs.readFileSync(BANS_FILE, 'utf8')) }catch(e){ return [] }
}

function addBan(author){
  try{
    const arr = readBans()
    if(!arr.includes(author)) arr.push(author)
    fs.writeFileSync(BANS_FILE, JSON.stringify(arr, null, 2))
  }catch(e){ console.error('failed to add ban', e) }
}

function removeBan(author){
  try{
    let arr = readBans()
    arr = arr.filter(a=>a !== author)
    fs.writeFileSync(BANS_FILE, JSON.stringify(arr, null, 2))
  }catch(e){ console.error('failed to remove ban', e) }
}

// simple sanitizer to escape angle brackets
function sanitize(str){
  if(!str || typeof str !== 'string') return ''
  return str.replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function readChat(){
  try{ return JSON.parse(fs.readFileSync(CHAT_FILE, 'utf8')) }catch(e){ return [] }
}

function readChatRoom(room){
  try{
    const all = JSON.parse(fs.readFileSync(CHAT_FILE, 'utf8'))
    if(!room) return all
    return all.filter(m=> (m.room||'main') === room)
  }catch(e){ return [] }
}

function appendChat(msg){
  try{
    const bans = readBans()
    if(bans.includes(msg.author)) return
    const arr = readChat()
    arr.push(msg)
    // keep last 1000 messages
    const trimmed = arr.slice(-1000)
    fs.writeFileSync(CHAT_FILE, JSON.stringify(trimmed, null, 2))
  }catch(e){ console.error('failed to append chat', e) }
}

// Serve uploads but do not send Content-Disposition attachment header
app.get('/uploads/:file', (req, res) => {
  const file = path.join(UPLOAD_DIR, req.params.file)
  if (!fs.existsSync(file)) return res.status(404).send('Not found')
  res.setHeader('X-Content-Protection', '1')
  res.sendFile(file)
})

app.get('/api/videos', (req, res) => {
  try{
    const raw = fs.readFileSync(META_FILE, 'utf8')
    const data = JSON.parse(raw)
    res.json(data)
  }catch(e){ res.json([]) }
})

// chat API: history
app.get('/api/chat/messages', (req, res)=>{
  try{
    const room = req.query.room ? String(req.query.room) : undefined
    res.json(readChatRoom(room))
  }catch(e){ res.json([]) }
})

// admin: ban/unban
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'devtoken'

app.post('/api/chat/ban', (req, res)=>{
  const token = req.header('x-admin-token')
  if(token !== ADMIN_TOKEN) return res.status(401).json({ error: 'unauthorized' })
  const author = req.body.author
  if(!author) return res.status(400).json({ error: 'missing author' })
  addBan(author)
  res.json({ ok: true })
})

app.post('/api/chat/unban', (req, res)=>{
  const token = req.header('x-admin-token')
  if(token !== ADMIN_TOKEN) return res.status(401).json({ error: 'unauthorized' })
  const author = req.body.author
  if(!author) return res.status(400).json({ error: 'missing author' })
  removeBan(author)
  res.json({ ok: true })
})

app.get('/api/chat/rooms', (req, res)=>{
  try{
    const all = readChat()
    const rooms = Array.from(new Set(all.map(m=>m.room||'main')))
    res.json(rooms)
  }catch(e){ res.json([]) }
})

app.post('/api/upload', upload.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no file' })
  const id = path.basename(req.file.filename, path.extname(req.file.filename))
  const meta = {
    id,
    title: req.body.title || req.file.originalname,
    description: req.body.description || '',
    filename: req.file.filename,
    createdAt: Date.now()
  }
  const raw = fs.readFileSync(META_FILE, 'utf8')
  const arr = JSON.parse(raw)
  arr.unshift(meta)
  fs.writeFileSync(META_FILE, JSON.stringify(arr, null, 2))
  res.json(meta)
})

app.get('/api/video/:id', (req, res) => {
  try{
    const raw = fs.readFileSync(META_FILE, 'utf8')
    const arr = JSON.parse(raw)
    const v = arr.find(x=>x.id === req.params.id)
    if(!v) return res.status(404).json({ error: 'not found' })
    res.json(v)
  }catch(e){ res.status(500).end() }
})

// Create HTTP server and attach WebSocket server
const http = require('http')
const server = http.createServer(app)
const { WebSocketServer } = require('ws')

const wss = new WebSocketServer({ server, path: '/ws' })

wss.on('connection', (ws, req)=>{
  // each socket will store a room (default 'main')
  ws._room = 'main'
  // wait for 'join' message to know which room to send
  let initialized = false

  const sendHistoryForRoom = (room)=>{
    try{ ws.send(JSON.stringify({ type: 'history', data: readChatRoom(room) })) }catch(e){}
  }

  ws.on('message', (raw)=>{
    try{
      const msg = JSON.parse(raw.toString())
      if(!msg || !msg.type) return

      if(msg.type === 'join'){
        const room = msg.room || 'main'
        ws._room = room
        initialized = true
        sendHistoryForRoom(room)
        return
      }

      if(msg.type === 'chat' && msg.data){
        const chatMsg = msg.data
        chatMsg.room = chatMsg.room || ws._room || 'main'
        // sanitize
        chatMsg.author = sanitize(String(chatMsg.author || 'زائر'))
        chatMsg.text = sanitize(String(chatMsg.text || ''))
        if(!chatMsg.id) chatMsg.id = String(Date.now())
        chatMsg.ts = chatMsg.ts || Date.now()
        // check bans
        const bans = readBans()
        if(bans.includes(chatMsg.author)) return
        appendChat(chatMsg)
        // broadcast to clients in same room
        const payload = JSON.stringify({ type: 'chat', data: chatMsg })
        wss.clients.forEach(c=>{
          try{
            if(c.readyState === c.OPEN && (c._room || 'main') === chatMsg.room) c.send(payload)
          }catch(e){}
        })
      }
    }catch(e){ console.error('ws message error', e) }
  })
})

server.listen(PORT, ()=> console.log(`Server (HTTP+WS) running on http://localhost:${PORT}`))
