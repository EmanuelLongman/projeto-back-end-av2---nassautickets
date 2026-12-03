import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';
import routes from './routes/index.js';

const app = express();
const origens = (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((x) => x.trim());
app.use(helmet());
app.use(cors({ origin: origens, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

const limiterLogin = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { mensagem: 'Muitas tentativas. Aguarde alguns minutos.' } });
const limiterEmissao = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { mensagem: 'Muitas emissões em sequência. Aguarde um instante.' } });
app.use('/api/auth/login', limiterLogin);
app.use('/api/senhas', limiterEmissao);
app.use('/api', routes);
app.use(rotaNaoEncontrada);
app.use(tratarErros);

export default app;
