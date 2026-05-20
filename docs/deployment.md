# Deployment

## Local dev

```bash
# 1. Backend
cd services/api
pip install -r requirements.txt
export MIMO_API_KEY="your_key"
uvicorn main:app --port 8001

# 2. Seed synthetic data
python ../../data/seed_synthetic.py

# 3. Frontend
cd ../../apps/web
npm install
npm run dev
```

Visit http://localhost:3000.

## Production (single host)

The reference deployment uses one Linux box with PM2 + Nginx in front:

```bash
# Build frontend
cd apps/web && npm run build

# Backend as a PM2 process
pm2 start "uvicorn main:app --host 127.0.0.1 --port 8001" \
  --name pabrikmimo-api --cwd services/api

# Frontend as a PM2 process
pm2 start "npm run start" \
  --name pabrikmimo-web --cwd apps/web

pm2 save
```

### Nginx

```nginx
server {
    listen 443 ssl;
    server_name pabrik.example.com;

    location /api/ {
        proxy_pass http://127.0.0.1:8001/api/;
        proxy_buffering off;
        client_max_body_size 25m;
    }
    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
```

## MQTT broadcast (optional)

For floor PA integration, point the `/api/broadcast` endpoint at an MQTT broker
that drives smart speakers. Add a thin worker that subscribes to the broadcast
topic and plays the audio:

```python
import json, base64, paho.mqtt.client as mqtt, simpleaudio

def on_msg(client, _, msg):
    payload = json.loads(msg.payload)
    audio = base64.b64decode(payload["audio_base64"])
    open("/tmp/play.wav", "wb").write(audio)
    simpleaudio.WaveObject.from_wave_file("/tmp/play.wav").play()

c = mqtt.Client()
c.connect("mqtt-broker.local", 1883)
c.subscribe("pabrik/broadcast")
c.on_message = on_msg
c.loop_forever()
```

## Environment

| Var | Description | Required |
| --- | --- | --- |
| `MIMO_API_KEY` | from platform.xiaomimimo.com | yes |
| `MIMO_BASE_URL` | upstream base URL | no |
| `PABRIK_DB` | path to SQLite DB | no (default `data/qppm.db`) |
| `NEXT_PUBLIC_API_BASE` | frontend → backend base URL | no (default same-origin) |
