# Fernhill: starter

The finished React app on sample data, and an almost empty backend. Follow the video to build the real API.

```bash
cd frontend/school-app
npm install
npm run dev        # http://localhost:5174, demo password: fernhill-demo

cd ../../backend
npm install
npm run db         # a local MongoDB (or use your own address in .env)
```

Node 22.22 or newer. `backend/.env.example` shows what goes in your `.env`.
`npm run seed` needs the models and `src/dates.js` from the video. It deletes what's in the database first.
