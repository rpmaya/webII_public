import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/user.model.js';
import { connectTestDb, closeTestDb } from './db.js';

describe('Tracks Endpoints', () => {
  let token = '';
  let adminToken = '';
  let trackId = '';

  beforeAll(async () => {
    await connectTestDb();

    const user = {
      name: 'Track Tester',
      email: `tracks_${Date.now()}@example.com`,
      password: 'TestPassword123'
    };

    const res = await request(app)
      .post('/api/auth/register')
      .send(user);

    token = res.body.token;

    // Admin: el registro nunca asigna el rol, así que se cambia directamente en la BD.
    // El token sigue valiendo: el rol se lee de la BD en cada petición.
    const resAdmin = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin Tester',
        email: `admin_${Date.now()}@example.com`,
        password: 'TestPassword123'
      });

    await User.findByIdAndUpdate(resAdmin.body.user._id, { role: 'admin' });
    adminToken = resAdmin.body.token;
  });

  afterAll(closeTestDb);

  describe('GET /api/tracks', () => {
    it('debería obtener lista de tracks', async () => {
      const res = await request(app)
        .get('/api/tracks')
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('POST /api/tracks', () => {
    it('debería crear un track', async () => {
      const track = {
        title: 'Test Track',
        duration: 180,
        genres: ['rock']
      };

      const res = await request(app)
        .post('/api/tracks')
        .set('Authorization', `Bearer ${token}`)
        .send(track)
        .expect(201);

      expect(res.body.data.title).toBe(track.title);
      trackId = res.body.data._id;
    });

    it('debería rechazar sin autenticación', async () => {
      await request(app)
        .post('/api/tracks')
        .send({ title: 'Sin Auth', duration: 100 })
        .expect(401);
    });

    it('debería rechazar un track sin título', async () => {
      // Con token: si falla, es por la validación y no por la autenticación
      const res = await request(app)
        .post('/api/tracks')
        .set('Authorization', `Bearer ${token}`)
        .send({ duration: 180 })
        .expect(400);

      expect(res.body.details[0].field).toBe('body.title');
    });
  });

  describe('GET /api/tracks/:id', () => {
    it('debería obtener un track por ID', async () => {
      const res = await request(app)
        .get(`/api/tracks/${trackId}`)
        .expect(200);

      expect(res.body.data._id).toBe(trackId);
    });

    it('debería devolver 404 para ID inexistente', async () => {
      await request(app)
        .get('/api/tracks/65f8b3a2c9d1e20012345678')
        .expect(404);
    });

    it('debería devolver 400 para un ID con formato no válido', async () => {
      const res = await request(app)
        .get('/api/tracks/abc')
        .expect(400);

      expect(res.body.details[0].field).toBe('params.id');
    });
  });

  describe('PUT /api/tracks/:id', () => {
    it('debería actualizar un track', async () => {
      const res = await request(app)
        .put(`/api/tracks/${trackId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Track Actualizado' })
        .expect(200);

      expect(res.body.data.title).toBe('Track Actualizado');
    });

    it('debería rechazar un título vacío', async () => {
      await request(app)
        .put(`/api/tracks/${trackId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: '' })
        .expect(400);
    });

    it('debería devolver 404 al actualizar un track inexistente', async () => {
      await request(app)
        .put('/api/tracks/65f8b3a2c9d1e20012345678')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Nadie' })
        .expect(404);
    });
  });

  describe('DELETE /api/tracks/:id', () => {
    it('debería rechazar para rol user (solo admin)', async () => {
      await request(app)
        .delete(`/api/tracks/${trackId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });

    it('debería eliminar un track (admin)', async () => {
      // Este test crea su propio track: no depende de los tests anteriores
      const created = await request(app)
        .post('/api/tracks')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Para borrar', duration: 60, genres: ['rock'] })
        .expect(201);

      const id = created.body.data._id;

      await request(app)
        .delete(`/api/tracks/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Comprobar el efecto: el track ya no existe
      await request(app)
        .get(`/api/tracks/${id}`)
        .expect(404);
    });

    it('debería devolver 404 al eliminar un track inexistente', async () => {
      await request(app)
        .delete('/api/tracks/65f8b3a2c9d1e20012345678')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
