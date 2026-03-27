require('dotenv').config();
const express = require('express');
const session = require('express-session');
const { Pool } = require('pg');
const nodemailer = require('nodemailer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS reservaciones (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        telefono VARCHAR(20) NOT NULL,
        email VARCHAR(150) NOT NULL,
        fecha DATE NOT NULL,
        hora TIME NOT NULL,
        personas INTEGER NOT NULL CHECK (personas >= 1 AND personas <= 20),
        notas TEXT,
        estado VARCHAR(20) DEFAULT 'pendiente',
        created_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('Base de datos inicializada correctamente.');
  } catch (err) {
    console.error('Error al inicializar la base de datos:', err.message);
  }
}

const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'la-flama-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 2,
  },
}));

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'No autorizado' });
}

function validateReservacion(data) {
  const errors = [];
  const { nombre, telefono, email, fecha, hora, personas } = data;

  if (!nombre || nombre.trim().length < 2 || nombre.trim().length > 100) {
    errors.push('El nombre debe tener entre 2 y 100 caracteres.');
  }

  const telRegex = /^[\d\s\-\+\(\)]{7,20}$/;
  if (!telefono || !telRegex.test(telefono.trim())) {
    errors.push('El teléfono no es válido.');
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email.trim())) {
    errors.push('El correo electrónico no es válido.');
  }

  const fechaDate = new Date(fecha);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  if (!fecha || isNaN(fechaDate.getTime()) || fechaDate < hoy) {
    errors.push('La fecha debe ser hoy o una fecha futura.');
  }

  const horaRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (!hora || !horaRegex.test(hora)) {
    errors.push('La hora no es válida.');
  }

  const numPersonas = parseInt(personas);
  if (!personas || isNaN(numPersonas) || numPersonas < 1 || numPersonas > 20) {
    errors.push('El número de personas debe ser entre 1 y 20.');
  }

  return errors;
}

app.post('/api/reservaciones', async (req, res) => {
  const { nombre, telefono, email, fecha, hora, personas, notas } = req.body;
  const errors = validateReservacion(req.body);

  if (errors.length > 0) {
    return res.status(400).json({ success: false, errors });
  }

  try {
    const result = await pool.query(
      `INSERT INTO reservaciones (nombre, telefono, email, fecha, hora, personas, notas)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [nombre.trim(), telefono.trim(), email.trim(), fecha, hora, parseInt(personas), notas?.trim() || null]
    );

    const reservacion = result.rows[0];
    const fechaFormateada = new Date(reservacion.fecha).toLocaleDateString('es-MX', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
    });

    const mailCliente = {
      from: `"La Flama Restaurante" <${process.env.EMAIL_USER}>`,
      to: reservacion.email,
      subject: '¡Tu reservación en La Flama está confirmada!',
      html: `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #1a1a1a; color: #f5f5f5; padding: 40px; border-radius: 8px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #c9a84c; font-size: 32px; margin: 0;">La Flama</h1>
            <p style="color: #8b1a1a; font-size: 14px; letter-spacing: 3px; margin: 5px 0;">RESTAURANTE MEXICANO</p>
          </div>
          <h2 style="color: #c9a84c; text-align: center;">¡Reservación Confirmada!</h2>
          <p style="color: #e0e0e0;">Hola <strong style="color: #c9a84c;">${reservacion.nombre}</strong>,</p>
          <p style="color: #e0e0e0;">Con gusto confirmamos tu reservación. Te esperamos con los brazos abiertos.</p>
          <div style="background: #2a2a2a; border-left: 4px solid #c9a84c; padding: 20px; margin: 25px 0; border-radius: 4px;">
            <p style="margin: 8px 0; color: #e0e0e0;"><strong style="color: #c9a84c;">Fecha:</strong> ${fechaFormateada}</p>
            <p style="margin: 8px 0; color: #e0e0e0;"><strong style="color: #c9a84c;">Hora:</strong> ${reservacion.hora.slice(0, 5)}</p>
            <p style="margin: 8px 0; color: #e0e0e0;"><strong style="color: #c9a84c;">Personas:</strong> ${reservacion.personas}</p>
            <p style="margin: 8px 0; color: #e0e0e0;"><strong style="color: #c9a84c;">Teléfono:</strong> ${reservacion.telefono}</p>
            ${reservacion.notas ? `<p style="margin: 8px 0; color: #e0e0e0;"><strong style="color: #c9a84c;">Notas:</strong> ${reservacion.notas}</p>` : ''}
          </div>
          <div style="background: #2a2a2a; padding: 20px; border-radius: 4px; margin-top: 20px;">
            <p style="margin: 4px 0; color: #a0a0a0; font-size: 14px;"><strong style="color: #c9a84c;">Dirección:</strong> Álvaro Obregón 123, Roma Norte, CDMX</p>
            <p style="margin: 4px 0; color: #a0a0a0; font-size: 14px;"><strong style="color: #c9a84c;">Teléfono:</strong> +52 55 1234 5678</p>
          </div>
          <p style="color: #707070; font-size: 12px; text-align: center; margin-top: 30px;">
            Si necesitas modificar tu reservación, contáctanos directamente.
          </p>
        </div>
      `,
    };

    const mailRestaurante = {
      from: `"Sistema La Flama" <${process.env.EMAIL_USER}>`,
      to: process.env.RESTAURANT_EMAIL || process.env.EMAIL_USER,
      subject: `Nueva reservación - ${reservacion.nombre} | ${fechaFormateada}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px;">
          <h2 style="color: #8b1a1a;">Nueva Reservación #${reservacion.id}</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Nombre</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${reservacion.nombre}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Teléfono</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${reservacion.telefono}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Email</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${reservacion.email}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Fecha</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${fechaFormateada}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Hora</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${reservacion.hora.slice(0, 5)}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Personas</td><td style="padding: 8px; border-bottom: 1px solid #eee;">${reservacion.personas}</td></tr>
            ${reservacion.notas ? `<tr><td style="padding: 8px; font-weight: bold;">Notas</td><td style="padding: 8px;">${reservacion.notas}</td></tr>` : ''}
          </table>
        </div>
      `,
    };

    try {
      await transporter.sendMail(mailCliente);
      await transporter.sendMail(mailRestaurante);
    } catch (mailErr) {
      console.error('Error al enviar correo:', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: '¡Reservación confirmada! Revisa tu correo.',
      reservacion: { id: reservacion.id, nombre: reservacion.nombre, fecha: reservacion.fecha, hora: reservacion.hora },
    });
  } catch (err) {
    console.error('Error al guardar reservación:', err.message);
    return res.status(500).json({ success: false, message: 'Error interno del servidor. Intenta de nuevo.' });
  }
});

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.json({ success: true });
  }
  return res.status(401).json({ success: false, message: 'Contraseña incorrecta.' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  return res.json({ success: true });
});

app.get('/api/admin/reservaciones', requireAdmin, async (req, res) => {
  const { buscar, fecha, estado, page = 1 } = req.query;
  const limit = 15;
  const offset = (parseInt(page) - 1) * limit;

  let conditions = [];
  let params = [];
  let idx = 1;

  if (buscar) {
    conditions.push(`(LOWER(nombre) LIKE $${idx} OR LOWER(email) LIKE $${idx} OR telefono LIKE $${idx})`);
    params.push(`%${buscar.toLowerCase()}%`);
    idx++;
  }
  if (fecha) {
    conditions.push(`fecha = $${idx}`);
    params.push(fecha);
    idx++;
  }
  if (estado) {
    conditions.push(`estado = $${idx}`);
    params.push(estado);
    idx++;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const countResult = await pool.query(`SELECT COUNT(*) FROM reservaciones ${where}`, params);
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT * FROM reservaciones ${where} ORDER BY fecha DESC, hora DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );

    const statsResult = await pool.query(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN estado = 'pendiente' THEN 1 END) as pendientes,
        COUNT(CASE WHEN estado = 'confirmada' THEN 1 END) as confirmadas,
        COUNT(CASE WHEN estado = 'cancelada' THEN 1 END) as canceladas,
        COALESCE(SUM(personas), 0) as total_personas
      FROM reservaciones
    `);

    return res.json({
      success: true,
      reservaciones: result.rows,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      stats: statsResult.rows[0],
    });
  } catch (err) {
    console.error('Error al obtener reservaciones:', err.message);
    return res.status(500).json({ success: false, message: 'Error al obtener los datos.' });
  }
});

app.patch('/api/admin/reservaciones/:id/estado', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;
  const estadosValidos = ['pendiente', 'confirmada', 'cancelada'];

  if (!estadosValidos.includes(estado)) {
    return res.status(400).json({ success: false, message: 'Estado no válido.' });
  }

  try {
    const result = await pool.query(
      'UPDATE reservaciones SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Reservación no encontrada.' });
    }
    return res.json({ success: true, reservacion: result.rows[0] });
  } catch (err) {
    console.error('Error al actualizar estado:', err.message);
    return res.status(500).json({ success: false, message: 'Error al actualizar.' });
  }
});

app.delete('/api/admin/reservaciones/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM reservaciones WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Reservación no encontrada.' });
    }
    return res.json({ success: true, message: 'Reservación eliminada.' });
  } catch (err) {
    console.error('Error al eliminar:', err.message);
    return res.status(500).json({ success: false, message: 'Error al eliminar.' });
  }
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`La Flama server corriendo en http://localhost:${PORT}`);
  });
});
