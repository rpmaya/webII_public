import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/user.model.js';
import { connectTestDb, closeTestDb } from './db.js';

describe('Auth Endpoints', () => {
  let token = '';

  // Base de datos de test: conectar antes y vaciar al terminar
  beforeAll(connectTestDb);
  afterAll(closeTestDb);

  const testUser = {
    name: 'Test User',
    email: `test_${Date.now()}@example.com`,
    password: 'TestPassword123'
  };

  describe('POST /api/auth/register', () => {
    it('debería registrar un nuevo usuario', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user.email).toBe(testUser.email);
      expect(res.body.user.role).toBe('user');
      expect(res.body.user).not.toHaveProperty('password');

      token = res.body.token;
    });

    it('debería rechazar email duplicado', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send(testUser)
        .expect(409);

      expect(res.body.error).toBe(true);
    });

    it('debería ignorar el rol enviado en el registro', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Quiere Ser Admin',
          email: `admin_${Date.now()}@example.com`,
          password: 'TestPassword123',
          role: 'admin'
        })
        .expect(201);

      expect(res.body.user.role).toBe('user');
    });

    it('debería rechazar datos inválidos', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid' })
        .expect(400);

      expect(res.body.error).toBe(true);
    });

    it('debería responder 400 a un JSON mal formado', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{ "email": ')
        .expect(400);

      expect(res.body.error).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('debería hacer login correctamente', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        })
        .expect(200);

      expect(res.body).toHaveProperty('token');
      token = res.body.token;
    });

    it('debería rechazar password incorrecto', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword123'
        })
        .expect(401);
    });

    it('debería rechazar usuario inexistente (misma respuesta: 401)', async () => {
      await request(app)
        .post('/api/auth/login')
        .send({
          email: 'noexiste@example.com',
          password: 'TestPassword123'
        })
        .expect(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('debería acceder con token válido', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body.email).toBe(testUser.email);
    });

    it('debería rechazar sin token', async () => {
      await request(app)
        .get('/api/auth/me')
        .expect(401);
    });

    it('debería rechazar token inválido', async () => {
      await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token_invalido')
        .expect(401);
    });

    it('debería rechazar el token de un usuario que ya no existe', async () => {
      const created = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Se Va',
          email: `borrado_${Date.now()}@example.com`,
          password: 'TestPassword123'
        })
        .expect(201);

      await User.findByIdAndDelete(created.body.user._id);

      await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${created.body.token}`)
        .expect(401);
    });
  });

  describe('Rutas que no existen', () => {
    it('debería responder 404 con el formato de error de la API', async () => {
      const res = await request(app)
        .get('/api/no-existe')
        .expect(404);

      expect(res.body.error).toBe(true);
    });
  });
});
