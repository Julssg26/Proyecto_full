// FILE: backend/src/controllers/equipment.controller.js
const pool = require('../config/db');

/* ─── GET /api/equipment ─── */
async function listEquipment(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM equipment ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) { next(err); }
}

/* ─── GET /api/equipment/:id ─── */
async function getEquipment(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM equipment WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Equipment not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
}

/* ─── POST /api/equipment ─── */
async function createEquipment(req, res, next) {
  try {
    const { code, type, model, area, status, hours_used } = req.body;

    const errors = [];
    if (!code  || code.trim().length < 1)  errors.push('code: required');
    if (!type  || type.trim().length < 1)  errors.push('type: required');
    if (!model || model.trim().length < 1) errors.push('model: required');
    if (errors.length) return res.status(400).json({ message: 'Validation error', details: errors });

    // Unique code check
    const [existing] = await pool.query('SELECT id FROM equipment WHERE code = ?', [code.trim()]);
    if (existing.length) return res.status(409).json({ message: 'Equipment code already exists' });

    const safeStatus = ['active','maintenance','inactive'].includes(status) ? status : 'active';
    const safeHours  = parseFloat(hours_used) || 0;

    const [result] = await pool.query(
      'INSERT INTO equipment (code, type, model, area, status, hours_used) VALUES (?, ?, ?, ?, ?, ?)',
      [code.trim(), type.trim(), model.trim(), area || null, safeStatus, safeHours]
    );

    const [newRow] = await pool.query('SELECT * FROM equipment WHERE id = ?', [result.insertId]);
    res.status(201).json(newRow[0]);
  } catch (err) { next(err); }
}

/* ─── PUT /api/equipment/:id ─── */
async function updateEquipment(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT id FROM equipment WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Equipment not found' });

    const { code, type, model, area, status, hours_used } = req.body;
    const errors = [];
    if (code  !== undefined && code.trim().length  < 1) errors.push('code: cannot be empty');
    if (type  !== undefined && type.trim().length  < 1) errors.push('type: cannot be empty');
    if (model !== undefined && model.trim().length < 1) errors.push('model: cannot be empty');
    if (errors.length) return res.status(400).json({ message: 'Validation error', details: errors });

    // Code uniqueness (excluding self)
    if (code) {
      const [dup] = await pool.query('SELECT id FROM equipment WHERE code = ? AND id != ?', [code.trim(), id]);
      if (dup.length) return res.status(409).json({ message: 'Equipment code already exists' });
    }

    const safeStatus = status && ['active','maintenance','inactive'].includes(status) ? status : undefined;
    const fields = [];
    const values = [];
    if (code)        { fields.push('code = ?');       values.push(code.trim()); }
    if (type)        { fields.push('type = ?');       values.push(type.trim()); }
    if (model)       { fields.push('model = ?');      values.push(model.trim()); }
    if (area !== undefined) { fields.push('area = ?'); values.push(area || null); }
    if (safeStatus)  { fields.push('status = ?');     values.push(safeStatus); }
    if (hours_used !== undefined) { fields.push('hours_used = ?'); values.push(parseFloat(hours_used) || 0); }

    if (!fields.length) return res.status(400).json({ message: 'No fields to update' });

    values.push(id);
    await pool.query(`UPDATE equipment SET ${fields.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query('SELECT * FROM equipment WHERE id = ?', [id]);
    res.json(updated[0]);
  } catch (err) { next(err); }
}

/* ─── DELETE /api/equipment/:id ─── */
async function deleteEquipment(req, res, next) {
  try {
    const { id } = req.params;
    const [existing] = await pool.query('SELECT id FROM equipment WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Equipment not found' });

    await pool.query('DELETE FROM equipment WHERE id = ?', [id]);
    res.json({ message: 'Equipment deleted' });
  } catch (err) { next(err); }
}

module.exports = { listEquipment, getEquipment, createEquipment, updateEquipment, deleteEquipment };
