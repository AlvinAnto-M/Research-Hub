import app from './handler.js';
const port = Number(process.env.PORT || 3001);
const server = app.listen(port, () => console.log(`Research Hub Express server: http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
