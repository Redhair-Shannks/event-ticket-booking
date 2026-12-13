import { Router } from 'express';
import type { AuthService } from '../../services/AuthService.js';
import { presentAuthResult } from '../presenters.js';
import { loginSchema, registerSchema } from '../schemas/authSchemas.js';
import { parseInput } from '../validation.js';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const input = parseInput(registerSchema, req.body);
    res.status(201).json(presentAuthResult(await auth.register(input)));
  });

  router.post('/login', async (req, res) => {
    const input = parseInput(loginSchema, req.body);
    res.json(presentAuthResult(await auth.login(input)));
  });

  return router;
}
